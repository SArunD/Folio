using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController(ITokenService tokenService, IUserService userService) : ControllerBase
{
    private readonly ITokenService _tokenService = tokenService;
    private readonly IUserService _userService = userService;

    [HttpPost("authenticate")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Authenticate([FromBody] AuthRequest request)
    {
        var user = await _userService.AuthenticateAsync(request.Username, request.Password);
        if (user == null) return Unauthorized("Invalid username or password.");

        var response = await _tokenService.CreateTokenAsync(user);
        return Ok(response);
    }

    [HttpGet("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Refresh([FromBody] RefreshRequest request)
    {
        try
        {
            var response = await _tokenService.RefreshTokenAsync(request.AccessToken, request.RefreshToken);
            return Ok(response);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
