namespace WeatherCrowe.Server;

using System.Linq;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using WeatherCrowe.Configuration;
using WeatherCrowe.ServiceDefaults;

public class Program
{
    private const string RabbitMqConnectionName = "RabbitMQ";

    /// <summary>
    /// Application entry point. Creates the web host builder, configures services and middleware,
    /// starts the host and blocks until shutdown. This method delegates detailed work to small,
    /// well-documented helper methods to keep the startup flow easy to follow.
    /// </summary>
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        using var startupLoggerFactory = LoggerFactory.Create(lb => lb.AddConsole());
        var startupLogger = startupLoggerFactory.CreateLogger<Program>();

        // Top-level, human-friendly diagnostics and logging configuration
        ConfigureLogging(builder);
        RabbitMqConfigurationDiagnostics.Log(
            builder.Configuration,
            builder.Environment,
            startupLogger,
            RabbitMqConnectionName
        );
        PrintConfiguredUrls(builder);
        PrintRegisteredHostedServicesDiagnostics(builder);

        // Apply default service conventions and register application services
        builder.AddServiceDefaults();
        ConfigureServices(builder);

        // Build, start and wait for shutdown inside a try/catch so startup exceptions are visible.
        try
        {
            var app = await BuildAndStartAppAsync(builder);

            // Wait until the host is gracefully shut down. If the app never binds to URLs,
            // the issue is likely earlier (service registration, app.StartAsync, or DB init).
            await app.WaitForShutdownAsync();
        }
        catch (Exception ex)
        {
            // Surface startup exceptions to console so CI/IDE logs contain the failure.
            Console.Error.WriteLine("Host terminated unexpectedly during startup:");
            Console.Error.WriteLine(ex.ToString());
            throw;
        }
    }

    /// <summary>
    /// Configure minimal console logging to ensure logs appear when running from CLI or IDE.
    /// </summary>
    private static void ConfigureLogging(WebApplicationBuilder builder)
    {
        builder.Logging.ClearProviders();
        builder.Logging.AddConsole();
    }

    /// <summary>
    /// Print configured binding URLs from configuration/environment to aid quick diagnostics.
    /// </summary>
    private static void PrintConfiguredUrls(WebApplicationBuilder builder)
    {
        var configuredUrls =
            builder.Configuration["urls"] ?? Environment.GetEnvironmentVariable("ASPNETCORE_URLS");
        Console.WriteLine($"Configured URLs (from config/env): {configuredUrls ?? "<none>"}");
    }

    /// <summary>
    /// Diagnostic helper that lists the concrete hosted services registered in DI. Useful when
    /// investigating startup hangs caused by background services.
    /// </summary>
    private static void PrintRegisteredHostedServicesDiagnostics(WebApplicationBuilder builder)
    {
        try
        {
            var hostedServiceTypes = builder
                .Services.Where(sd =>
                    sd.ServiceType == typeof(IHostedService)
                    || (
                        sd.ImplementationType != null
                        && sd.ImplementationType.GetInterfaces().Contains(typeof(IHostedService))
                    )
                )
                .Select(sd => sd.ImplementationType?.FullName ?? sd.ServiceType.FullName)
                .Distinct()
                .ToArray();

            Console.WriteLine(
                hostedServiceTypes.Length == 0
                    ? "Registered hosted services: <none>"
                    : $"Registered hosted services: {string.Join(", ", hostedServiceTypes)}"
            );
        }
        catch (Exception ex)
        {
            // Avoid crashing diagnostics if reflection fails
            Console.WriteLine($"Failed to enumerate hosted services: {ex.Message}");
        }
    }

    /// <summary>
    /// Configure all application services (DI registrations). This method groups related
    /// registrations together and keeps the Main method concise.
    /// </summary>
    private static void ConfigureServices(WebApplicationBuilder builder)
    {
        ConfigureOptions(builder);
        ConfigureMediaServices(builder);
        ConfigureDashboardAndBackgroundServices(builder);
        ConfigureAuthenticationAndAuthorization(builder);
        ConfigureConverter(builder);
        ConfigureRabbitMqIfEnabled(builder);
        ConfigureSseAndDbServices(builder);
        ConfigureBlogServices(builder);
        ConfigureWxSimServices(builder);
        ConfigureEmailServices(builder);
        ConfigureMvcAndOpenApi(builder);
    }

    /// <summary>
    /// Configure strongly-typed options and register concrete options for direct injection.
    /// </summary>
    private static void ConfigureOptions(WebApplicationBuilder builder) { }

    /// <summary>
    /// Register blog/media related services and the image processing queue.
    /// </summary>
    private static void ConfigureMediaServices(WebApplicationBuilder builder) { }

    /// <summary>
    /// Register home page dashboard related services and background hosted services.
    /// </summary>
    private static void ConfigureDashboardAndBackgroundServices(WebApplicationBuilder builder)
    {
        // Home page dashboard background service (register concrete instance, map interface and hosted service)
    }

    /// <summary>
    /// Configure authentication (JWT) and authorization services.
    /// </summary>
    private static void ConfigureAuthenticationAndAuthorization(WebApplicationBuilder builder) { }

    /// <summary>
    /// Read and apply converter-related configuration flags. This is separated to keep
    /// authentication and other registrations focused.
    /// </summary>
    private static void ConfigureConverter(WebApplicationBuilder builder) { }

    /// <summary>
    /// Configure RabbitMQ related registrations when enabled in configuration.
    /// This isolates broker-specific logic so it is easy to disable for local dev or tests.
    /// </summary>
    private static void ConfigureRabbitMqIfEnabled(WebApplicationBuilder builder) { }

    /// <summary>
    /// Configure SSE broadcaster, DuckDB lazy connection, shared DB service and related registrations.
    /// </summary>
    private static void ConfigureSseAndDbServices(WebApplicationBuilder builder)
    {
        // SSE broadcaster used by dashboard
    }

    /// <summary>
    /// Register blog-related services and ensure database schema.
    /// </summary>
    private static void ConfigureBlogServices(WebApplicationBuilder builder)
    {
        // Database initialization is orchestrated in Program startup.
    }

    /// <summary>
    /// Register WxSim forecast generation service.
    /// </summary>
    private static void ConfigureWxSimServices(WebApplicationBuilder builder) { }

    /// <summary>
    /// Register email service and memory cache used by the contact controller.
    /// </summary>
    private static void ConfigureEmailServices(WebApplicationBuilder builder) { }

    /// <summary>
    /// Configure MVC and OpenAPI (Swagger) registrations.
    /// </summary>
    private static void ConfigureMvcAndOpenApi(WebApplicationBuilder builder)
    {
        builder.Services.AddControllersWithViews();
        builder.Services.AddOpenApi();
    }

    /// <summary>
    /// Build the WebApplication from the supplied builder, configure the middleware pipeline,
    /// start the host and return the started <see cref="WebApplication"/> instance.
    /// </summary>
    /// <param name="builder">WebApplicationBuilder used to build the host.</param>
    private static async Task<WebApplication> BuildAndStartAppAsync(WebApplicationBuilder builder)
    {
        // Builder.Build() wires up DI and validates options. Failures here often point to
        // missing configuration or invalid service registrations.
        var app = builder.Build();

        // Diagnostic output to confirm environment and URLs (app.Urls populated after StartAsync)
        Console.WriteLine($"Environment: {app.Environment.EnvironmentName}");

        app.MapDefaultEndpoints();

        // Map the default controller route so conventional controllers like HomeController are reachable.
        app.MapDefaultControllerRoute();

        app.UseDefaultFiles();
        app.MapStaticAssets();

        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
        }

        app.UseCors(cors =>
            cors.WithOrigins(
                    "http://localhost:5102",
                    "http://localhost:5104",
                    "http://localhost:5106"
                )
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials()
        );

        //            app.UseHttpsRedirection();

        app.UseAuthentication();
        app.UseAuthorization();

        app.MapControllers();

        app.MapFallbackToFile("/index.html");

        // Database initialization can be a common startup stall if migrations or schema checks
        // are slow or blocked by connectivity. If the host hangs before binding URLs, inspect
        // database logs and configuration used here.
        await EnsureDatabaseReadyAsync(app.Services, builder.Configuration).ConfigureAwait(false);

        Console.WriteLine("Starting host...");
        // StartAsync is where Kestrel binds to ports. If localhost times out, check for
        // port conflicts, certificate issues, or blocking hosted services starting here.
        await app.StartAsync();

        // app.Urls is populated after StartAsync
        Console.WriteLine($"Bound URLs: {string.Join(", ", app.Urls ?? Array.Empty<string>())}");

        return app;
    }

    private static async Task EnsureDatabaseReadyAsync(
        IServiceProvider services,
        IConfiguration configuration
    ) { }
}
