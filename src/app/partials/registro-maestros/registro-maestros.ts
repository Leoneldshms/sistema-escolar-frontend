import { Component, inject, Input, OnInit } from '@angular/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { Location } from '@angular/common';
import { MaestrosService } from '../../services/maestros-service';
import { DatosMaestro } from '../../interfaces/usuarios.interfaces';
import { NotificationService } from '../../services/tools/notification-service';

@Component({
  selector: 'app-registro-maestros',
  imports: [
    ...SHARED_IMPORTS
  ],
  templateUrl: './registro-maestros.html',
  styleUrl: './registro-maestros.scss',
})
export class RegistroMaestros implements OnInit {
  @Input() rol: string = '';
  @Input() datos_user: DatosMaestro = {} as DatosMaestro;

  private location = inject(Location);
  private maestrosService = inject(MaestrosService);
  private notificationService = inject(NotificationService);

  public maestro: any = {};
  public errors: any = {};
  public editar: boolean = false;
  public idUser: number = 0;

  constructor() { }

  ngOnInit(): void {
    this.maestro = this.maestrosService.esquemaMaestro();
    console.log('Datos del maestro:', this.maestro);
  }

  public regresar(): void {
    this.location.back();
  }

  public registrar() {
    this.errors = {};
    this.errors = this.maestrosService.validarMaestro(this.maestro, this.editar);

    console.log('Errores de validación:', this.errors);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    // El backend espera los datos del usuario y del maestro en el nivel principal.
    const maestroParaEnviar = {
      id_trabajador: this.maestro.id_trabajador,
      password: this.maestro.password,
      first_name: this.maestro.first_name,
      last_name: this.maestro.last_name,
      email: this.maestro.email,

      fecha_nacimiento: this.maestro.fecha_nacimiento,
      telefono: this.maestro.telefono,
      rfc: this.maestro.rfc,
      cubiculo: this.maestro.cubiculo,
      area_investigacion: Number(this.maestro.area_investigacion),
      materias: this.maestro.materias
    };

    // Llamada al backend con el objeto estructurado
    this.maestrosService.registrarMaestro(maestroParaEnviar).subscribe({
      next: (response) => {
        console.log('Respuesta del backend (Maestro):', response);
        this.notificationService.success('Maestro registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        console.error('Respuesta del backend:', error.error);
        console.error('Error al registrar el maestro:', error);
        this.notificationService.error('Error al registrar el maestro');
      }
    });
  }

  public actualizar() {
    // TODO: Implementar lógica de actualización si se requiere
  }

  public soloLetras(event: KeyboardEvent): void {
    const charCode = event.key.charCodeAt(0);

    if (
      !(charCode >= 65 && charCode <= 90) &&
      !(charCode >= 97 && charCode <= 122) &&
      charCode !== 32
    ) {
      event.preventDefault();
    }
  }
}
