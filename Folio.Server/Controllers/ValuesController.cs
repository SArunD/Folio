using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public sealed class ValuesController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new[] { "value1", "value2" });
}
