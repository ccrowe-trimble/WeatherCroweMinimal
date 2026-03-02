namespace WeatherCrowe.Server;

using System.Data;
using RabbitMQ.Client;

public class RabbitMqSubscriberService : BackgroundService
{
    private readonly ILogger<RabbitMqSubscriberService> _logger;
    private readonly IRabbitMQSubscriber _subscriber;
    private readonly IConfiguration _configuration;
    private readonly Lazy<Task<RabbitMQ.Client.IConnection>> _connectionLazy;
    private DateTime _lastDateTime = DateTime.Now.AddMinutes(-1);

    public RabbitMqSubscriberService(
        ILogger<RabbitMqSubscriberService> logger,
        IRabbitMQSubscriber subscriber,
        IConfiguration configuration,
        Lazy<Task<RabbitMQ.Client.IConnection>> connectionLazy
    )
    {
        _logger = logger;
        _subscriber = subscriber;
        _configuration = configuration;
        _connectionLazy = connectionLazy;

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
            // Resolve the singleton connection created by your DI registration.
            // Await the Task once; do NOT dispose the IConnection if it is a shared singleton.
            var connection = await _connectionLazy.Value;

            // Create and dispose a channel for this service. If you plan to keep a long-lived consumer,
            // create a channel and consumer here and keep it open until stoppingToken is signaled.
            using var channel = await connection.CreateChannelAsync();

            await channel.QueueDeclareAsync(
                queue: "weather/Live",
                durable: false,
                exclusive: false,
                autoDelete: false,
                arguments: null
            );

            if (_logger.IsEnabled(LogLevel.Information))
            {
                _logger.LogInformation("Subscribed to queue 'weather/Live'");
            }

            await Task.Delay(Timeout.InfiniteTimeSpan, stoppingToken);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // normal shutdown
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Exception while running the Rabbit MQ Subscriber worker");
        }

        if (_logger.IsEnabled(LogLevel.Information))
        {
            _logger.LogInformation("Stopping Rabbit MQ Subscriber worker");
        }
    }
}
