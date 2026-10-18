using Folio.Server.Models;
using Folio.Server.Models.Auth;
using Folio.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController(ITokenService tokenService) : ControllerBase
{
    // TODO: replace with real credential validation against the user store.
    [HttpPost("login")]
    [AllowAnonymous]
    public ActionResult<TokenResponse> Login(LoginRequest request)
    {
        var user = new User { Id = 1, Username = request.Username };
        var token = tokenService.CreateToken(user);
        return new TokenResponse(token);
    }

    [HttpGet("me")]
    [Authorize]
    public ActionResult<string> Me() => User.Identity?.Name ?? "anonymous";
}
