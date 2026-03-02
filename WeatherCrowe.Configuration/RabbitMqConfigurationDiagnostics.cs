using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace WeatherCrowe.Configuration;

public static class RabbitMqConfigurationDiagnostics
{
    public static void Log(
        IConfiguration configuration,
        IHostEnvironment environment,
        ILogger logger,
        string connectionName,
        string aspireConnectionStringKey = "Aspire:RabbitMQ:Client:ConnectionString"
    )
    {
        var connectionStringKey = $"ConnectionStrings:{connectionName}";
        var environmentKey = $"ConnectionStrings__{connectionName}";

        var effective = configuration.GetConnectionString(connectionName);
        var appsettingsValue = ReadConnectionStringFromJson(
            Path.Combine(environment.ContentRootPath, "appsettings.json"),
            connectionName
        );
        var appsettingsEnvironmentValue = ReadConnectionStringFromJson(
            Path.Combine(
                environment.ContentRootPath,
                $"appsettings.{environment.EnvironmentName}.json"
            ),
            connectionName
        );
        var aspireValue = configuration[aspireConnectionStringKey];
        var environmentOverride = Environment.GetEnvironmentVariable(environmentKey);

        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation(
                "RabbitMQ config check: Key={Key}, Effective={Effective}, AppSettings={AppSettings}, AppSettingsEnvironment={AppSettingsEnvironment}, Aspire={Aspire}, EnvironmentOverridePresent={EnvironmentOverridePresent}",
                connectionStringKey,
                MaskConnectionString(effective),
                MaskConnectionString(appsettingsValue),
                MaskConnectionString(appsettingsEnvironmentValue),
                MaskConnectionString(aspireValue),
                !string.IsNullOrWhiteSpace(environmentOverride)
            );
        }

        if (configuration is IConfigurationRoot root)
        {
            var providers = root.Providers.Select(p => p.GetType().Name).Distinct().ToArray();
            logger.LogInformation(
                "Configuration providers loaded: {Providers}",
                providers.Length == 0 ? "<none>" : string.Join(", ", providers)
            );
        }

        if (!string.IsNullOrWhiteSpace(environmentOverride))
        {
            logger.LogWarning(
                "RabbitMQ connection string is overridden by environment variable '{EnvironmentKey}'. This may come from launch profile or machine/user env vars.",
                environmentKey
            );
        }

        if (
            !string.IsNullOrWhiteSpace(effective)
            && !string.IsNullOrWhiteSpace(appsettingsEnvironmentValue)
            && !string.Equals(effective, appsettingsEnvironmentValue, StringComparison.Ordinal)
        )
        {
            logger.LogWarning(
                "Effective RabbitMQ connection string does not match appsettings.{EnvironmentName}.json key '{Key}'.",
                environment.EnvironmentName,
                connectionStringKey
            );
        }

        if (
            !string.IsNullOrWhiteSpace(effective)
            && !string.IsNullOrWhiteSpace(aspireValue)
            && !string.Equals(effective, aspireValue, StringComparison.Ordinal)
        )
        {
            logger.LogWarning(
                "ConnectionStrings and Aspire RabbitMQ connection strings differ. Standardize to one source of truth."
            );
        }
    }

    private static string? ReadConnectionStringFromJson(string filePath, string name)
    {
        if (!File.Exists(filePath))
        {
            return null;
        }

        using var stream = File.OpenRead(filePath);
        using var json = JsonDocument.Parse(stream);

        return
            !json.RootElement.TryGetProperty("ConnectionStrings", out var connectionStrings)
            || !connectionStrings.TryGetProperty(name, out var value)
            ? null
            : value.GetString();
    }

    private static string MaskConnectionString(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return "<null>";
        }

        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri))
        {
            return "<set>";
        }

        var userInfo = uri.UserInfo;
        var userName = string.IsNullOrWhiteSpace(userInfo)
            ? ""
            : userInfo.Split(':', 2)[0] + ":***@";

        return $"{uri.Scheme}://{userName}{uri.Host}:{uri.Port}";
    }
}
