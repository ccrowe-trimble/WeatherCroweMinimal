namespace WeatherCrowe.Server;

using System.Data;
using RabbitMQ.Client;

public class RabbitMqSubscriberService : BackgroundService
{
    private readonly ILogger<RabbitMqSubscriberService> _logger;
    private readonly IRabbitMQSubscriber _subscriber;
    private readonly IConfiguration _configuration;
    private DateTime _lastDateTime = DateTime.Now.AddMinutes(-1);

    public RabbitMqSubscriberService(
        ILogger<RabbitMqSubscriberService> logger,
        IRabbitMQSubscriber subscriber,
        IConfiguration configuration
    )
    {
        _logger = logger;
        _subscriber = subscriber;
        _configuration = configuration;

        string fileVersion;
        try
        {
            var assemblyLocation = typeof(RabbitMqSubscriberService).Assembly.Location;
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
                "Rabbit MQ Subscriber Worker initialized. FileVersion={FileVersion}",
                fileVersion
            );
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            var factory = new ConnectionFactory { HostName = "localhost" };
            using var connection = await factory.CreateConnectionAsync();
            using var channel = await connection.CreateChannelAsync();

            await channel.QueueDeclareAsync(
                queue: "hello",
                durable: false,
                exclusive: false,
                autoDelete: false,
                arguments: null
            );

            await Task.Delay(Timeout.InfiniteTimeSpan, stoppingToken);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Exception while stopping the Rabbit MQ Subscriber worker");
        }

        if (_logger.IsEnabled(LogLevel.Information))
        {
            _logger.LogInformation("Stopping Rabbit MQ Subscriber worker");
        }
    }
}
