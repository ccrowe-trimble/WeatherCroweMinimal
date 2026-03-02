namespace WeatherCrowe.Server;

using System.Data;

public class Worker : BackgroundService
{
    private readonly ILogger<Worker> _logger;
    private readonly ICloudSensorIII _cloudSensorIII;
    private readonly IRabbitMQPublisher _publisher;
    private readonly IConfiguration _configuration;
    private DateTime _lastDateTime = DateTime.Now.AddMinutes(-1);

    public Worker(
        ILogger<Worker> logger,
        IRabbitMQPublisher publisher,
        ICloudSensorIII cloudSensorIII,
        IConfiguration configuration
    )
    {
        _logger = logger;
        _cloudSensorIII = cloudSensorIII;
        _publisher = publisher;
        _configuration = configuration;

        string fileVersion;
        try
        {
            var assemblyLocation = typeof(Worker).Assembly.Location;
            fileVersion =
                System.Diagnostics.FileVersionInfo.GetVersionInfo(assemblyLocation).FileVersion
                ?? "unknown";
        }
        catch
        {
            fileVersion = "unknown";
        }

        if (_logger.IsEnabled(LogLevel.Information))
        {
            _logger.LogInformation(
                "Cloud Sensor Worker initialized. FileVersion={FileVersion}",
                fileVersion
            );
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Avoid async void by starting a fire-and-forget task for each incoming packet.
        _cloudSensorIII.OnDataReceived = packet =>
        {
            // Fire-and-forget but capture exceptions inside the task.
            _ = HandleDataAsync(packet, stoppingToken);
        };

        if (_logger.IsEnabled(LogLevel.Information))
        {
            _logger.LogInformation("Starting Cloud Sensor III data acquisition");
        }

        try
        {
            await _cloudSensorIII.Start(stoppingToken).ConfigureAwait(false);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Expected on shutdown.
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed while starting the cloud sensor");
            throw;
        }
        finally
        {
            try
            {
                await _cloudSensorIII.Stop().ConfigureAwait(false);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Exception while stopping the cloud sensor");
            }

            if (_logger.IsEnabled(LogLevel.Information))
            {
                _logger.LogInformation("Stopping Cloud Sensor III data acquisition");
            }
        }
    }

    private async Task HandleDataAsync(
        CloudSensorDataPacket dataPacket,
        CancellationToken cancellationToken
    )
    {
        try
        {
            if (cancellationToken.IsCancellationRequested)
                return;

            // Only process once per minute
            if (DateTime.Now.Minute != _lastDateTime.Minute)
            {
                _lastDateTime = DateTime.Now;
                LogPacket(dataPacket);
                await SaveToDatabase(dataPacket, cancellationToken).ConfigureAwait(false);
                await PublishToRabbitMq(dataPacket).ConfigureAwait(false);
            }
        }
        catch (Exception ex)
        {
            if (_logger.IsEnabled(LogLevel.Error))
            {
                _logger.LogError(
                    ex,
                    "Unhandled exception while handling data packet #{Frame}",
                    dataPacket?.FrameSequenceNumber
                );
            }
        }
    }

    private async Task PublishToRabbitMq(CloudSensorDataPacket dataPacket)
    {
        // Publish the packet after successful DB insert
        try
        {
            await _publisher.Send(dataPacket).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            if (_logger.IsEnabled(LogLevel.Warning))
            {
                _logger.LogWarning(
                    ex,
                    "Failed to publish data packet #{Frame} after DB save",
                    dataPacket.FrameSequenceNumber
                );
            }
        }
    }

    private static void AddParameter(
        SqlCommand command,
        string parameterName,
        SqlDbType sqlDbType,
        object? value
    )
    {
        var parameter = command.Parameters.Add(parameterName, sqlDbType);
        parameter.Value = value ?? DBNull.Value;
    }

    private async Task SaveToDatabase(
        CloudSensorDataPacket dataPacket,
        CancellationToken cancellationToken
    )
    {
        const string SqlText =
            @"INSERT INTO CloudSensor(DateTime,SensorTemp,SkyTemp,ClarityPercent,LightnessPercent,Rain)
VALUES (@DateTime,@SensorTemp,@SkyTemp,@ClarityPercent,@LightnessPercent,@Rain)";

        try
        {
            var connectionString = _configuration.GetConnectionString("WeatherDatabase");
            await using var conn = new SqlConnection(connectionString);
            await conn.OpenAsync(cancellationToken).ConfigureAwait(false);

            await using var command = new SqlCommand(SqlText, conn);

            // Round to the minute (preserve Kind)
            var now = DateTime.Now;
            var rounded = new DateTime(now.Ticks - (now.Ticks % TimeSpan.TicksPerMinute), now.Kind);

            AddParameter(command, "@DateTime", SqlDbType.DateTime, rounded);

            // Convert floats to decimal for DB parameters
            AddParameter(
                command,
                "@SensorTemp",
                SqlDbType.Decimal,
                Convert.ToDecimal(dataPacket.SensorTemperature)
            );
            AddParameter(
                command,
                "@SkyTemp",
                SqlDbType.Decimal,
                Convert.ToDecimal(dataPacket.SkyTemperature)
            );
            AddParameter(
                command,
                "@ClarityPercent",
                SqlDbType.Decimal,
                Convert.ToDecimal(dataPacket.Clarity)
            );
            AddParameter(
                command,
                "@LightnessPercent",
                SqlDbType.Decimal,
                Convert.ToDecimal(dataPacket.Light)
            );
            AddParameter(command, "@Rain", SqlDbType.Decimal, Convert.ToDecimal(dataPacket.Rain));

            var rowsAffected = await command
                .ExecuteNonQueryAsync(cancellationToken)
                .ConfigureAwait(false);

            if (rowsAffected <= 0)
            {
                if (_logger.IsEnabled(LogLevel.Warning))
                {
                    _logger.LogWarning(
                        "No rows were inserted for packet #{Frame}",
                        dataPacket.FrameSequenceNumber
                    );
                }
            }
        }
        catch (Exception ex)
        {
            if (_logger.IsEnabled(LogLevel.Error))
            {
                _logger.LogError(
                    ex,
                    "Failed to save CloudSensor packet #{Frame} to database",
                    dataPacket?.FrameSequenceNumber
                );
            }
        }
    }

    private void LogPacket(CloudSensorDataPacket dataPacket)
    {
        if (_logger.IsEnabled(LogLevel.Information))
        {
            _logger.LogInformation(
                "{Timestamp}, #={Frame}, Sensor={Sensor}, Sky={Sky}, Clarity={Clarity}, Light={Light}, Rain={Rain}, CloudType={Type}",
                DateTime.Now,
                dataPacket.FrameSequenceNumber,
                dataPacket.SensorTemperature,
                dataPacket.SkyTemperature,
                dataPacket.Clarity,
                dataPacket.Light,
                dataPacket.Rain,
                dataPacket.CloudType
            );
        }
    }
}
