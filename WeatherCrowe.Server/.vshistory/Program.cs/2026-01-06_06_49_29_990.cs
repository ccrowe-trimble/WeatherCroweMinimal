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

        var app = builder.Build();

        app.Run();
    }
}
