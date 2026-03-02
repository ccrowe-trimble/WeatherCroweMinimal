// This file configures and runs the .NET Aspire distributed application.
// It sets up the application builder, adds the necessary projects, and starts the application.

using System.Collections.Generic;
using System.Linq;
using Aspire.Hosting;
using Aspire.Hosting.JavaScript;
using Microsoft.Extensions.Logging;

namespace WeatherCrowe.AppHost;

/// <summary>
/// Entry point for the WeatherCrowe distributed application.
/// This program sets up and runs a .NET Aspire app that orchestrates multiple projects and services,
/// including RabbitMQ for messaging, a weather server, and an Aurora Cloud Sensor III service.
/// </summary>
public partial class Program
{
    private static void Main(string[] args)
    {
        var builder = DistributedApplication.CreateBuilder(args);

        // Add the WeatherCrowe Server project to the distributed application.
        // This project is referenced as "weathercrowe-server" and will be included in the app's orchestration.
        // It is configured with a reference to the RabbitMQ messaging service.
        var backend = builder
            .AddProject<Projects.WeatherCrowe_Backend>("weather-backend")
            .WithHttpEndpoint(name: "frontend-http", port: 7001, env: "XXXXX-PORT");

        using var loggerFactory = LoggerFactory.Create(logging =>
        {
            logging.ClearProviders();
            logging.AddSimpleConsole(o =>
            {
                o.SingleLine = true;
                o.TimestampFormat = "HH:mm:ss ";
            });
            logging.SetMinimumLevel(LogLevel.Debug);
        });

        var logger = loggerFactory.CreateLogger("WeatherCrowe.AppHost");

        logger.LogInformation("Configuring frontend vite app: weatherlive-frontend");
        // Ensure the correct npm script is used to run the Vite app.
        // This ensures Aspire looks in the right place regardless of where the AppHost is running
        var vitePath = Path.GetFullPath(
            Path.Combine(builder.AppHostDirectory, "..", "WeatherCrowe.FrontEnd")
        );
        logger.LogInformation("Vite app path resolved to: {vitePath}", vitePath);

        var frontend = builder
            .AddViteApp("frontend", vitePath)
            .WithReference(backend)
            .WithEnvironment("BACKEND_URL", backend.GetEndpoint("backend-http"))
            .WithHttpEndpoint(name: "frontend-http", port: 5102, env: "PORT")
            .WithExternalHttpEndpoints()
            .WaitFor(backend);

        logger.LogInformation(
            "Frontend resource configured on {endPoints} port {Port} connecing to back end {backend}",
            FormatEndpoints(
                new[] { frontend.GetEndpoint("frontend-http"), backend.GetEndpoint("backend-http") }
            ),
            5102,
            FormatEndPoint(backend.GetEndpoint("backend-http"))
        );

        // Build the distributed application configuration and run it.
        // This starts the application, launching all added projects and services.
        builder.Build().Run();
        return;
    }

    private static string FormatEndpoints(IEnumerable<EndpointReference>? endpoints)
    {
        if (endpoints == null)
            return string.Empty;

        // Format each endpoint; FormatEndPoint will return an informative placeholder for
        // unallocated endpoints so the log output is actionable.
        var formatted = endpoints.Where(e => e != null).Select(FormatEndPoint);
        return string.Join(", ", formatted);
    }

    private static string FormatEndPoint(EndpointReference endpointReference)
    {
        if (endpointReference is null)
        {
            return string.Empty;
        }

        if (!endpointReference.IsAllocated)
        {
            // Provide an explicit, useful placeholder so logs show which endpoint is unallocated.
            var resourceName = endpointReference.Resource?.Name ?? "<unknown-resource>";
            var epName = endpointReference.EndpointName ?? "<unknown-endpoint>";
            return $"<unallocated:{resourceName}:{epName}>";
        }

        var host = string.IsNullOrEmpty(endpointReference.Host)
            ? "localhost"
            : endpointReference.Host;
        var portPart = endpointReference.Port > 0 ? $":{endpointReference.Port}" : string.Empty;
        return $"http://{host}{portPart}";
    }
}
