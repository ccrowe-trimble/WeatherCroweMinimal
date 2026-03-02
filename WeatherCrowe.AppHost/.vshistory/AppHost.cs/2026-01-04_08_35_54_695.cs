// This file configures and runs the .NET Aspire distributed application.
// It sets up the application builder, adds the necessary projects, and starts the application.

using Aspire.Hosting; // Implicitly used for DistributedApplication

/// <summary>
/// Entry point for the WeatherCrowe distributed application.
/// This program sets up and runs a .NET Aspire app that orchestrates multiple projects and services,
/// including RabbitMQ for messaging, a weather server, and an Aurora Cloud Sensor III service.
/// </summary>


// Create a builder for the distributed application using the provided command-line arguments.
// This initializes the hosting environment for the Aspire app.
var builder = DistributedApplication.CreateBuilder(args);

var username = builder.AddParameter("username", secret: true);
var password = builder.AddParameter("password", secret: true);

// This service is named "messaging" and will be used by other projects for communication.
// Add RabbitMQ as a messaging service to the distributed application.
var rabbitmq = builder.AddRabbitMQ("rabbitmq", username, password).WithManagementPlugin();

// Add the WeatherCrowe Server project to the distributed application.
// This project is referenced as "weathercrowe-server" and will be included in the app's orchestration.
// It is configured with a reference to the RabbitMQ messaging service.
builder.AddProject<Projects.WeatherCrowe_Server>("backend").WithReference(rabbitmq);

// Add the Aurora Cloud Sensor III project to the distributed application.
// This project is referenced as "weathercrowe-auroracloudsensoriii" and will be included in the app's orchestration.
// It is configured with a reference to the RabbitMQ messaging service.
builder
    .AddProject<Projects.weathercrowe_AuroraCloudSensorIII>("auroracloudsensoriii")
    .WithReference(rabbitmq);

// Build the distributed application configuration and run it.
// This starts the application, launching all added projects and services.
builder.AddProject<Projects.weathercrowe_DavisVantagePro2>("davisvantagepro2");

// Build the distributed application configuration and run it.
// This starts the application, launching all added projects and services.
builder.AddProject<Projects.weathercrowe_sunrecorder>("weathercrowe-sunrecorder");

// Build the distributed application configuration and run it.
// This starts the application, launching all added projects and services.
builder.Build().Run();
