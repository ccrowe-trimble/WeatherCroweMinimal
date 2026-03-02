var builder = DistributedApplication.CreateBuilder(args);

builder.AddProject<Projects.WeatherCrowe_Server>("weathercrowe-server");

builder.AddProject<Projects.weathercrowe_AuroraCloudSensorIII>("weathercrowe-auroracloudsensoriii");

builder.Build().Run();
