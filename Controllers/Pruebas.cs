using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using Models;
using Contextos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
namespace Controllers;
using Models;
using SendGrid;
using SendGrid.Helpers.Mail;
public class pruebasController:ControllerBase
{
    private readonly ApplicationDbContext db;
    private readonly DbProyectoWebContext dbD;
    protected readonly IConfiguration _config;

    public pruebasController(IConfiguration config,ApplicationDbContext _db, DbProyectoWebContext _DBD)
    {
        _config = config;
        db=_db;
        dbD=_DBD;
    }
    [HttpPost("/Prueba")]
    public async Task<IActionResult> enviarMail()
    {
        try
        {
            if (_config["SendGridKey"] is null)
            {
                throw new Exception("El pedo es el config");
            }
            var apiKey = _config["SendGridKey"];
            /* var options = new SendGridClientOptions
            {
                ApiKey = apiKey
            };
            options.SetDataResidency("eu"); 
            var client = new SendGridClient(options); */
            // uncomment the above 6 lines if you are sending mail using a regional EU subuser
            // and remove the client declaration just below
            var client = new SendGridClient(apiKey);
            var from = new EmailAddress("rodriguezalvarezmichel20@gmail.com", "Example User");
            var subject = "Sending with SendGrid is Fun";
            var to = new EmailAddress("macigan2012@gmail.com", "Example User");
            var plainTextContent = "and easy to do anywhere, even with C#";
            var htmlContent = "<strong>and easy to do anywhere, even with C#</strong>";
            var msg = MailHelper.CreateSingleEmail(from, to, subject, plainTextContent, htmlContent);
            var response = await client.SendEmailAsync(msg);
            if(response.IsSuccessStatusCode)
            {
                return Ok();
            }
            else
            {
                return BadRequest("Algo salio mal en el response");
            }
        }
        catch(Exception ex)
        {
            return BadRequest(ex.InnerException is null?ex.Message:ex.InnerException.Message);
        }
    }
    
}