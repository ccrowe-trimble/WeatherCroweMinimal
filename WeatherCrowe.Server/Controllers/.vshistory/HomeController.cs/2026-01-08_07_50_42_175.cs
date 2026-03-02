using Microsoft.AspNetCore.Mvc;

namespace WeatherCrowe.Server.Controllers;

public class HomeController : Controller
{
    public IActionResult Index()
    {
        return View();
    }
}
