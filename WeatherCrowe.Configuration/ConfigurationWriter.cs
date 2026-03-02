using System.Text.Json;

namespace WeatherCrowe.Configuration;

public static class ConfigurationWriter
{
    public static void UpdateConnectionString(string appSettingsPath, string name, string value)
    {
        if (string.IsNullOrWhiteSpace(appSettingsPath))
        {
            throw new ArgumentException("App settings path is required.", nameof(appSettingsPath));
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("Connection string name is required.", nameof(name));
        }

        var root = File.Exists(appSettingsPath)
            ? JsonDocument.Parse(File.ReadAllText(appSettingsPath)).RootElement.Clone()
            : default;

        using var output = new MemoryStream();
        using (var writer = new Utf8JsonWriter(output, new JsonWriterOptions { Indented = true }))
        {
            writer.WriteStartObject();

            if (root.ValueKind == JsonValueKind.Object)
            {
                foreach (var prop in root.EnumerateObject())
                {
                    if (prop.NameEquals("ConnectionStrings"))
                    {
                        WriteConnectionStrings(writer, prop.Value, name, value);
                    }
                    else
                    {
                        prop.WriteTo(writer);
                    }
                }
            }

            if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("ConnectionStrings", out _))
            {
                WriteConnectionStrings(writer, null, name, value);
            }

            writer.WriteEndObject();
        }

        File.WriteAllBytes(appSettingsPath, output.ToArray());
    }

    private static void WriteConnectionStrings(
        Utf8JsonWriter writer,
        JsonElement? existing,
        string name,
        string value
    )
    {
        writer.WritePropertyName("ConnectionStrings");
        writer.WriteStartObject();

        if (existing.HasValue)
        {
            foreach (var cs in existing.Value.EnumerateObject())
            {
                if (!cs.NameEquals(name))
                {
                    cs.WriteTo(writer);
                }
            }
        }

        writer.WriteString(name, value);
        writer.WriteEndObject();
    }
}
