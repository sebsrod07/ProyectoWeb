using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Models;

namespace Contextos;

public partial class DbProyectoWebContext : DbContext
{
    public DbProyectoWebContext()
    {
    }

    public DbProyectoWebContext(DbContextOptions<DbProyectoWebContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Ingreso> Ingresos { get; set; }

    public virtual DbSet<Propietario> Propietarios { get; set; }

    public virtual DbSet<Trabajadoresr> Trabajadoresrs { get; set; }

    public virtual DbSet<Vehiculo> Vehiculos { get; set; }

    public virtual DbSet<VerIngreso> VerIngresos { get; set; }

    public virtual DbSet<VerPropietario> VerPropietarios { get; set; }

    public virtual DbSet<VerTrabajadore> VerTrabajadores { get; set; }

    public virtual DbSet<VerUsuario> VerUsuarios { get; set; }

    public virtual DbSet<VerVehiculo> VerVehiculos { get; set; }

    public virtual DbSet<VerVehiculosPropietario> VerVehiculosPropietarios { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
#warning To protect potentially sensitive information in your connection string, you should move it out of source code. You can avoid scaffolding the connection string by using the Name= syntax to read it from configuration - see https://go.microsoft.com/fwlink/?linkid=2131148. For more guidance on storing connection strings, see https://go.microsoft.com/fwlink/?LinkId=723263.
        => optionsBuilder.UseSqlServer("Data Source=proyectoweb.database.windows.net;Initial Catalog=DB_ProyectoWeb;Persist Security Info=True;User ID=c4m1ock;Password=lolalaloca413&;Pooling=False;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=True");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Ingreso>(entity =>
        {
            entity.HasKey(e => e.IdSalida);

            entity.Property(e => e.IdSalida).HasColumnName("idSalida");
            entity.Property(e => e.CurpAutorizador)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP_Autorizador");
            entity.Property(e => e.FechaSalida)
                .HasComment("Fecha")
                .HasDefaultValueSql("(CONVERT([date],getdate()))", "DEFAULT_Ingresos_fechaSalida")
                .HasColumnName("fechaSalida");
            entity.Property(e => e.HoraSalida)
                .HasComment("hora de salida del vehiculo")
                .HasDefaultValueSql("(CONVERT([time],getdate()))", "DEFAULT_Ingresos_horaSalida")
                .HasColumnName("horaSalida");
            entity.Property(e => e.IdUsuario)
                .HasMaxLength(256)
                .HasComment("Mail del usuario que salio con el vehiculo")
                .HasColumnName("idUsuario");
            entity.Property(e => e.PlacasVehiculo)
                .HasMaxLength(7)
                .IsUnicode(false)
                .IsFixedLength()
                .HasComment("Placas del vehiculo de salida")
                .HasColumnName("placasVehiculo");

            entity.HasOne(d => d.CurpAutorizadorNavigation).WithMany(p => p.Ingresos)
                .HasForeignKey(d => d.CurpAutorizador)
                .HasConstraintName("FK_Ingresos_Trabajadoresr");

            entity.HasOne(d => d.PlacasVehiculoNavigation).WithMany(p => p.Ingresos)
                .HasForeignKey(d => d.PlacasVehiculo)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Ingresos_Vehiculos");
        });

        modelBuilder.Entity<Propietario>(entity =>
        {
            entity.HasKey(e => e.CurpPropietario);

            entity.Property(e => e.CurpPropietario)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP_Propietario");
            entity.Property(e => e.CorreoPropietario)
                .HasMaxLength(256)
                .HasColumnName("Correo_Propietario");
            entity.Property(e => e.MapellidoPropietario)
                .HasMaxLength(50)
                .HasColumnName("MApellido:Propietario");
            entity.Property(e => e.PapellidoPropietario)
                .HasMaxLength(50)
                .HasColumnName("PApellido_Propietario");
            entity.Property(e => e.PnombrePropietario)
                .HasMaxLength(50)
                .HasColumnName("PNombre_Propietario");
            entity.Property(e => e.RfcPropietario)
                .HasMaxLength(50)
                .HasColumnName("RFC_Propietario");
            entity.Property(e => e.SnombrePropietario)
                .HasMaxLength(50)
                .HasColumnName("SNombre_Propietario");
        });

        modelBuilder.Entity<Trabajadoresr>(entity =>
        {
            entity.HasKey(e => e.CurpTrabajador).HasName("PK_Trabajadores");

            entity.ToTable("Trabajadoresr");

            entity.Property(e => e.CurpTrabajador)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP_Trabajador");
            entity.Property(e => e.CorreoTrabajador)
                .HasMaxLength(256)
                .HasColumnName("Correo_Trabajador");
            entity.Property(e => e.MapellidoTrabajador)
                .HasMaxLength(50)
                .HasColumnName("MApellido_Trabajador");
            entity.Property(e => e.PapellidoTrabajador)
                .HasMaxLength(50)
                .HasColumnName("PApellido_Trabajador");
            entity.Property(e => e.PnombreTrabajador)
                .HasMaxLength(50)
                .HasColumnName("PNombre_Trabajador");
            entity.Property(e => e.RfcTrabajador)
                .HasMaxLength(50)
                .HasColumnName("RFC_Trabajador");
            entity.Property(e => e.SnombreTrabajador)
                .HasMaxLength(50)
                .HasColumnName("SNombre_Trabajador");
        });

        modelBuilder.Entity<Vehiculo>(entity =>
        {
            entity.HasKey(e => e.PlacaVehiculo);

            entity.HasIndex(e => e.NumeroSerieVehiculo, "VehiculoUnique")
                .IsUnique()
                .IsDescending();

            entity.Property(e => e.PlacaVehiculo)
                .HasMaxLength(7)
                .IsUnicode(false)
                .IsFixedLength()
                .HasColumnName("Placa_Vehiculo");
            entity.Property(e => e.ColorVehiculo)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("Color_Vehiculo");
            entity.Property(e => e.CurppropietarioVehiculo)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURPPropietario_Vehiculo");
            entity.Property(e => e.EstatusVehiculo)
                .HasMaxLength(10)
                .IsUnicode(false)
                .IsFixedLength()
                .HasDefaultValue("BAJA", "DEFAULT_Vehiculos_estatus")
                .HasColumnName("Estatus_Vehiculo");
            entity.Property(e => e.FabricanteVehiculo)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("Fabricante_Vehiculo");
            entity.Property(e => e.ModeloVehiculo)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("Modelo_Vehiculo");
            entity.Property(e => e.NumeroSerieVehiculo)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("NumeroSerie_Vehiculo");
            entity.Property(e => e.TipoVehiculo)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("Tipo_Vehiculo");

            entity.HasOne(d => d.CurppropietarioVehiculoNavigation).WithMany(p => p.Vehiculos)
                .HasForeignKey(d => d.CurppropietarioVehiculo)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Vehiculos_A_CURPPropietarios");
        });

        modelBuilder.Entity<VerIngreso>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verIngresos");

            entity.Property(e => e.Autorizador).HasMaxLength(203);
            entity.Property(e => e.Curp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(122)
                .IsUnicode(false);
            entity.Property(e => e.FechaSalida).HasColumnName("fechaSalida");
            entity.Property(e => e.HoraSalida).HasColumnName("horaSalida");
            entity.Property(e => e.NombreCompleto).HasMaxLength(203);
            entity.Property(e => e.NumeroSerie)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Placas)
                .HasMaxLength(7)
                .IsUnicode(false)
                .IsFixedLength();
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.UserName).HasMaxLength(256);
        });

        modelBuilder.Entity<VerPropietario>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verPropietarios");

            entity.Property(e => e.Correo).HasMaxLength(50);
            entity.Property(e => e.Curp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP");
            entity.Property(e => e.NombreCompleto).HasMaxLength(203);
            entity.Property(e => e.Rfc)
                .HasMaxLength(50)
                .HasColumnName("RFC");
        });

        modelBuilder.Entity<VerTrabajadore>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verTrabajadores");

            entity.Property(e => e.Correo).HasMaxLength(50);
            entity.Property(e => e.Curp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP");
            entity.Property(e => e.NombreCompleto).HasMaxLength(203);
            entity.Property(e => e.Rfc)
                .HasMaxLength(50)
                .HasColumnName("RFC");
        });

        modelBuilder.Entity<VerUsuario>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verUsuarios");

            entity.Property(e => e.Correo).HasMaxLength(50);
            entity.Property(e => e.Curp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP");
            entity.Property(e => e.NombreCompleto).HasMaxLength(203);
            entity.Property(e => e.Rfc)
                .HasMaxLength(50)
                .HasColumnName("RFC");
        });

        modelBuilder.Entity<VerVehiculo>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verVehiculos");

            entity.Property(e => e.Descripcion)
                .HasMaxLength(122)
                .IsUnicode(false);
            entity.Property(e => e.Estatus)
                .HasMaxLength(10)
                .IsUnicode(false)
                .IsFixedLength();
            entity.Property(e => e.NumeroSerie)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Placas)
                .HasMaxLength(6)
                .IsUnicode(false)
                .IsFixedLength();
            entity.Property(e => e.Propietario)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false);
        });

        modelBuilder.Entity<VerVehiculosPropietario>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("verVehiculos_Propietarios");

            entity.Property(e => e.Correo).HasMaxLength(50);
            entity.Property(e => e.Curp)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("CURP");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(122)
                .IsUnicode(false);
            entity.Property(e => e.Estatus)
                .HasMaxLength(10)
                .IsUnicode(false)
                .IsFixedLength();
            entity.Property(e => e.NombreCompleto).HasMaxLength(203);
            entity.Property(e => e.NumeroSerie)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Placas)
                .HasMaxLength(6)
                .IsUnicode(false)
                .IsFixedLength();
            entity.Property(e => e.Rfc)
                .HasMaxLength(50)
                .HasColumnName("RFC");
            entity.Property(e => e.Tipo)
                .HasMaxLength(20)
                .IsUnicode(false);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
