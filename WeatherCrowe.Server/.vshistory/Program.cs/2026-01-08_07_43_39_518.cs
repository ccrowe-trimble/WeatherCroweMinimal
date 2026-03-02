namespace WeatherCrowe.Server;

public class Program
{
    private const string RabbitMqConnectionName = "cloudSensor";

    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.AddServiceDefaults();

        // Add services to the container.
        builder.AddRabbitMQClient(connectionName: RabbitMqConnectionName);
        builder.Services.AddSingleton<IRabbitMQSubscriber, RabbitMQSubscriber>();
        builder.Services.AddHostedService<RabbitMqSubscriberService>();

        // C#
        builder.Services.AddSingleton(sp =>
        {
            var cfg = sp.GetRequiredService<IConfiguration>().GetSection("RabbitMq");
            var factory = new RabbitMQ.Client.ConnectionFactory
            {
                HostName = cfg.GetValue<string>("Host", "192.168.3.2"),
                UserName = cfg.GetValue<string>("Username", "ccrowe"),
                Password = cfg.GetValue<string>("Password", "$zulu$1234"),
                Port = cfg.GetValue<int?>("Port") ?? 5672,
            };
            // Use Lazy<Task<IConnection>> to support async connection creation
            return new Lazy<Task<RabbitMQ.Client.IConnection>>(
                () => factory.CreateConnectionAsync()
            );
        });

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

        app.Run();
    }
}
