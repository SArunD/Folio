using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.RateLimiting;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("auth")]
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
        if (!Request.UsesCookieAuth()) return Ok(response);

        Response.AppendAuthCookies(response, request.RememberMe);
        return Ok(response with { AccessToken = null, RefreshToken = null });
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<RefreshResponse>> Refresh(
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RefreshRequest? request)
    {
        var useCookies = Request.UsesCookieAuth();
        var refreshToken = useCookies
            ? Request.Cookies[AuthCookies.RefreshToken]
            : request?.RefreshToken;

        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return BadRequest(new { message = "Refresh token is required." });
        }

        try
        {
            var response = await _tokenService.RefreshTokenAsync(refreshToken);
            if (!useCookies) return Ok(response);

            var rememberMe = Request.Cookies[AuthCookies.RememberMe] == "1";
            Response.AppendAuthCookies(
                new AuthResponse(response.AccessToken, response.RefreshToken, response.ExpiresOn),
                rememberMe);
            return Ok(response with { AccessToken = null, RefreshToken = null });
        }
        catch (Exception)
        {
            return BadRequest(new { message = "Refresh token is invalid, expired, or revoked." });
        }
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        if (User.Identity?.IsAuthenticated == true)
        {
            await _tokenService.RevokeTokenAsync(User.GetUserId());
        }

        Response.DeleteAuthCookies();
        return NoContent();
    }
}
