// This file configures and runs the .NET Aspire distributed application.
// It sets up the application builder, adds the necessary projects, and starts the application.

using Aspire.Hosting; // Implicitly used for DistributedApplication

// Create a builder for the distributed application using the provided command-line arguments.
// This initializes the hosting environment for the Aspire app.
var builder = DistributedApplication.CreateBuilder(args);

var rabbitmq = builder.AddRabbitMQ("messaging");

builder.AddProject<Projects.ExampleProject>().WithReference(rabbitmq);

// Add the WeatherCrowe Server project to the distributed application.
// This project is referenced as "weathercrowe-server" and will be included in the app's orchestration.
builder.AddProject<Projects.WeatherCrowe_Server>("weathercrowe-server");

// Add the Aurora Cloud Sensor III project to the distributed application.
// This project is referenced as "weathercrowe-auroracloudsensoriii" and will be included in the app's orchestration.
builder.AddProject<Projects.weathercrowe_AuroraCloudSensorIII>("weathercrowe-auroracloudsensoriii");

// Build the distributed application configuration and run it.
// This starts the application, launching all added projects and services.
builder.Build().Run();
