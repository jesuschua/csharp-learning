// See https://aka.ms/new-console-template for more information

using System;
using System.IO.Pipelines;
using System.Net.NetworkInformation;

class MainApp
{
    public static void Main()
    {
        Console.WriteLine("Welcome. What would you like to do?");
        Console.WriteLine("1. Greet Me");
        Console.WriteLine("2. Add Two Numbers");
        Console.WriteLine("3. IsPrime");
        Console.WriteLine("4. SumOfPrimes");
        string? choice = Console.ReadLine();

        if (choice == "1") 
        {
            string name = Greeter.GetName();
            Greeter.Greet(name);
        } 
        else if (choice == "2") 
        {
            int sum = Adder.GetNumbersAndAdd();
            Console.WriteLine($"The sum is: {sum}");
        }
        else if (choice == "3")
        {
            Console.WriteLine("Enter your number?");
            string? input = Console.ReadLine();
            int num = Adder.HandleNullOrInvalidInput(input);
            bool primality = IsPrime.Checker(num);
            Console.WriteLine($"The primality is {primality}");
        } 
        else if (choice == "4")
        {
            Console.WriteLine("Enter your number?");
            string? input = Console.ReadLine();
            int num = Adder.HandleNullOrInvalidInput(input);
            long sumPrimes = SumOfPrimes.Summer(num);
            Console.WriteLine($"The sum of primes is {sumPrimes}");
        }
        else 
        {
            Console.WriteLine("Invalid choice.");
        }
    }
}

class Adder
{
    public static int GetNumbersAndAdd() 
    {
        Console.WriteLine("Enter first number:");
        string? input1 = Console.ReadLine();
        Console.WriteLine("Enter second number:");
        string? input2 = Console.ReadLine();

        int num1 = HandleNullOrInvalidInput(input1);
        int num2 = HandleNullOrInvalidInput(input2);

        return Add(num1, num2);
    }

    public static int HandleNullOrInvalidInput(string? input) 
    {
        if (input == null || !int.TryParse(input, out int result)) 
        {
            return 0;
        }
        return result;
    }
    public static int Add(int a, int b) 
    {
        return a + b;
    }
}

class Greeter
{
    public static string GetName() 
    {
        Console.WriteLine("What is your name?");
        string? input = Console.ReadLine();
        return HandleNullInput(input);
    }
    public static string HandleNullInput(string? input) 
    {
        if (input == null || input.Trim() == "") 
        {
            return "Guest";
        }
        return input;
    }
    public static void Greet(string name) 
    {
        Console.WriteLine($"Hello, {name}!");
    }
}

class IsPrime

{
    public static bool Checker(int num)
    {
    bool result = true;
    if (num < 2){
        result = false;
    }
    else if (num == 2){
        result = true;        
    }
    else if (num % 2 == 0){
        result = false;
    }
    else for (int i = 3; i < Math.Sqrt(num) + 1; i += 2){
        if (num % i == 0)
            {
                result = false;
                // Console.WriteLine($"{i} is a divisor");
                break;
            }    
        }
    return result;
    }
}
class SumOfPrimes
{
    public static long Summer(int num)
    {
    long sum = 0;
    for (int i = 1; i < num; i++)
        {
            if (IsPrime.Checker(i))
            {
                // Console.WriteLine($"{sum},{i}");
                sum += i;
            }
        }
    return sum;
    }

}