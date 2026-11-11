using System.Net;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Server.Extensions;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var status = exception is APIException api ? api.Status : HttpStatusCode.InternalServerError;
        var isServerError = status == HttpStatusCode.InternalServerError;

        if (isServerError)
            logger.LogError(exception, "Unhandled exception");
        else
            logger.LogWarning(exception, "Request failed with {Status}", (int)status);

        httpContext.Response.StatusCode = (int)status;
        await httpContext.Response.WriteAsJsonAsync(new ProblemDetails
        {
            Status = (int)status,
            Title = isServerError ? "An unexpected error occurred." : exception.Message
        }, cancellationToken);

        return true;
    }
}
