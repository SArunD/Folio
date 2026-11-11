using System.Net;

namespace Folio.Server.Extensions;

// Thrown to short-circuit a request with a specific status code.
public sealed class APIException(HttpStatusCode status, string message) : Exception(message)
{
    public HttpStatusCode Status { get; } = status;
}
