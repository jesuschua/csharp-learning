namespace CsharpAPIs.Tests;

public class IsPrimeTests
{
    [TestCase(0, false)]
    [TestCase(1, false)]
    [TestCase(2, true)]
    [TestCase(9, false)]
    [TestCase(13, true)]
    [TestCase(17, true)]
    public void Checker_returns_whether_number_is_prime(long number, bool expected)
    {
        var result = IsPrime.Checker(number);

        Assert.That(result.IsPrime, Is.EqualTo(expected));
    }
}