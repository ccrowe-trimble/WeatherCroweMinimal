namespace WeatherCrowe.Server;

public class Program
{
    private const string RabbitMqExchange = "weather_topic";
    private const string RabbitMqConnectionName = "clousSensor";

    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.AddServiceDefaults();

        // Add services to the container.
        builder.AddRabbitMQClient(connectionName: RabbitMqConnectionName);
        builder.Services.AddSingleton<IRabbitMQSubscriber, RabbitMQSubscriber>();

        builder.Services.AddControllers();
        // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
        builder.Services.AddOpenApi();

        var app = builder.Build();

        app.MapDefaultEndpoints();

        app.UseDefaultFiles();
        app.MapStaticAssets();

        // Configure the HTTP request pipeline.
        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
        }

        app.UseHttpsRedirection();

        app.UseAuthorization();

        app.MapControllers();

        app.MapFallbackToFile("/index.html");

        builder.Services.AddSingleton<IRabbitMQSubscriber, RabbitMQSubscriber>();

        var host = builder.Build();
        // Declare the exchange at startup using the registered IConnection
        try
        {
            using var scope = host.Services.CreateScope();
            var connection =
                scope.ServiceProvider.GetRequiredService<RabbitMQSubscriber.Client.IConnection>();

            var arguments = new Dictionary<string, object?>
            {
                // 1 minute in milliseconds: 1 * 60 * 1000 = 60000
                { "x-message-ttl", 60000 },
            };

            // Use the async channel API and wait for the exchange declare to complete
            var channelTask = connection.CreateChannelAsync();
            channelTask.Wait();
            using var channel = channelTask.Result;

            var declareTask = channel.ExchangeDeclareAsync(
                exchange: RabbitMqExchange,
                type: RabbitMQSubscriber.Client.ExchangeType.Topic,
                durable: true,
                autoDelete: false,
                arguments: arguments
            );
            declareTask.Wait();
        }
        catch (Exception ex)
        {
            var logger = host.Services.GetService<Microsoft.Extensions.Logging.ILogger<Program>>();
            logger?.LogError(ex, "Failed to declare RabbitMQ exchange at startup");
        }

        app.Run();
    }
}
