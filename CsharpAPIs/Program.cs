using Microsoft.AspNetCore.Identity.Data;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5010";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddOpenApi("v2", options =>
{
    options.OpenApiVersion = OpenApiSpecVersion.OpenApi3_0;

    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "My Greeting API";
        document.Info.Version = "2.0.0";
        return Task.CompletedTask;
    });
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("GitHubPages", policy =>
        policy.WithOrigins("https://jesuschua.github.io")
            .AllowAnyMethod()
            .AllowAnyHeader());
});

var app = builder.Build();
app.UseCors("GitHubPages");

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(
            Path.Combine(app.Environment.ContentRootPath, "node_modules", "swagger-ui-dist")),
        RequestPath = "/swagger-ui"
    });

    app.MapGet("", () => Results.Content("""
        <!DOCTYPE html>
        <html>
        <head>
            <link rel="stylesheet" href="/swagger-ui/swagger-ui.css">
            <meta charset="utf-8">
        </head>
        <body>
            <div id="swagger-ui"></div>
            <script src="/swagger-ui/swagger-ui-bundle.js"></script>
            <script>
                SwaggerUIBundle({
                    url: "/openapi/v2.json",
                    dom_id: "#swagger-ui"
                });
            </script>
        </body>
        </html>
        """, "text/html")).ExcludeFromDescription();
}

app.MapGet("/greet", (string? name, CancellationToken cancellationToken) =>
{
    string greeting = CreateGreeting(name);
    return TypedResults.Ok(new GreetingResponse(greeting));
})
.WithName("GetGreeting")
.WithSummary("Creates a greeting.");

static string CreateGreeting(string? name)
{
    if (string.IsNullOrWhiteSpace(name))
        name = "Guest";

    return $"Hello, {name}!";
}

app.MapGet("/isprime", (long num, CancellationToken cancellationToken) =>
{
    return IsPrime.Checker(num);
});

app.MapGet("/prime-factors", (long num, CancellationToken cancellationToken) =>
{
    return PrimeFactors.PrimeFactorGetter(num);
});

app.Run();

public class IsPrime
{
    public static PrimeResult Checker(long num)
    {
        if (num < 2)
        {
            return new PrimeResult(false, null, null);
        }
        else if (num == 2)
        {
            return new PrimeResult(true, null, null);
        }
        else if (num % 2 == 0)
        {
            return new PrimeResult(false, 2, num / 2);
        }
        else for (long i = 3; i < Math.Sqrt(num) + 1; i += 2)
        {
            if (num % i == 0)
            {
                return new PrimeResult(
                    false,
                    i,
                    num / i
                );
            }
        }
        return new PrimeResult(true, null, null);
    }
}

class PrimeFactors
{
    public static List<long> PrimeFactorGetter(long num)
    {
        List<long> results = [];

        PrimeResult NumPrimeResult = IsPrime.Checker(num);
        if (NumPrimeResult.IsPrime)
        {
            return [num];
        }
        else
            while (num % 2 == 0)
            {
                results.Add(2);
                num = num / 2;
            }
        long numDivisor = 3;
        while (numDivisor <= num)
        {
            while (num % numDivisor == 0)
            {
                results.Add(numDivisor);
                num /= numDivisor;
            }
            numDivisor += 2;
        }
        return results;
    }

}

public sealed record PrimeResult(bool IsPrime, long? FirstFactor, long? SecondFactor);
public sealed record GreetingResponse(string Message);