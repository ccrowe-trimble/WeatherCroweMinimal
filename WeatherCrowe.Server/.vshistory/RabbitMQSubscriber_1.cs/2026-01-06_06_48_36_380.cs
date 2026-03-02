using RabbitMQ.Client;

namespace WeatherCrowe.Server;

public class RabbitMQSubscriber(IConnection connection) : IRabbitMQSubscriber
{
    private readonly IConnection _connection =
        connection ?? throw new ArgumentNullException(nameof(connection));
    private const string ExchangeName = "weather_topic";
    private const string RoutingKey = "cloudsensor1.data";
    private long messagesRead = 0;
}
