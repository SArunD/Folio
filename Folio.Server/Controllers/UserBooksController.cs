using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public sealed class UserBooksController(IUserBookService userBookService) : ControllerBase
{
    private readonly IUserBookService _userBookService = userBookService;

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<UserBookResponse>> Get(Guid id)
    {
        var item = await _userBookService.GetAsync(User.GetUserId(), id);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserBookResponse>>> GetAll()
        => Ok(await _userBookService.GetAllAsync(User.GetUserId()));

    [HttpGet("filter")]
    public async Task<ActionResult<IReadOnlyList<UserBookResponse>>> GetFiltered([FromQuery] Dictionary<string, string> filter)
        => Ok(await _userBookService.GetFilteredAsync(User.GetUserId(), filter));

    [HttpPost]
    public async Task<ActionResult<UserBookResponse>> Create([FromBody] CreateUserBookRequest request)
    {
        var item = await _userBookService.CreateAsync(User.GetUserId(), request);
        return Created($"/api/userbooks/{item.Id}", item);
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<UserBookResponse>> Update(Guid id, [FromBody] UpdateUserBookRequest request)
    {
        var item = await _userBookService.UpdateAsync(User.GetUserId(), id, request);
        return item is null ? NotFound() : Ok(item);
    }

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult> Delete(Guid id)
    {
        var deleted = await _userBookService.DeleteAsync(User.GetUserId(), id);
        return deleted ? NoContent() : NotFound();
    }

    [HttpPost("import")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserBookResponse>> Import([FromBody] ImportUserBookRequest request)
    {
        try
        {
            var item = await _userBookService.ImportAsync(User.GetUserId(), request);
            return item is null ? NotFound("No matching book found on Google Books.") : Ok(item);
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message);
        }
    }
}
