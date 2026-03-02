namespace WeatherCrowe.Server;

using System.Data;
using System.Text;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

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

            // Create an async consumer and attach an event handler to process incoming messages.
            var consumer = new AsyncEventingBasicConsumer(channel);
            consumer.ReceivedAsync += async (sender, ea) =>
            {
                try
                {
                    var body = ea.Body.ToArray();
                    var message = Encoding.UTF8.GetString(body);

                    // Simple de-dup / rate check example using _lastDateTime (adjust logic as needed)
                    var now = DateTime.UtcNow;
                    if ((now - _lastDateTime).TotalMilliseconds < 10)
                    {
                        // too-frequent message (example); nack without requeue to drop
                        await channel.BasicNackAsync(
                            ea.DeliveryTag,
                            multiple: false,
                            requeue: false
                        );
                        return;
                    }

                    _lastDateTime = now;

                    if (_logger.IsEnabled(LogLevel.Information))
                    {
                        _logger.LogInformation(
                            "Received message from 'weather/Live': {Message}",
                            message
                        );
                    }

                    // TODO: decode/deserialize and forward to application logic or _subscriber as needed.
                    // Example: if IRabbitMQSubscriber gains a method, call it here.

                    // Acknowledge successful processing
                    await channel.BasicAckAsync(ea.DeliveryTag, multiple: false);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error processing RabbitMQ message");
                    try
                    {
                        // Nack and do not requeue to avoid potential poison queue loops.
                        await channel.BasicNackAsync(
                            ea.DeliveryTag,
                            multiple: false,
                            requeue: false
                        );
                    }
                    catch
                    {
                        // ignoring ack/nack failures
                    }
                }

                await Task.Yield();
            };

            // Start consuming. Use manual acks to ensure messages are processed reliably.
            await channel.BasicConsumeAsync(
                queue: "weather/Live",
                autoAck: false,
                consumer: consumer
            );

            if (_logger.IsEnabled(LogLevel.Information))
            {
                _logger.LogInformation(
                    "Subscribed to queue 'weather/Live' and attached message handler"
                );
            }

            // Keep the service running until cancellation is requested.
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
