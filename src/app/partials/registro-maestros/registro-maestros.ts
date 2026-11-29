import { Location } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MaestroApi, ErroresFormulario, RegistroMaestro } from '../../interfaces/usuarios.interfaces';
import { MaestrosService } from '../../services/maestros-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { SHARED_IMPORTS } from '../../shared/shared.imports';

@Component({
  selector: 'app-registro-maestros',
  imports: [...SHARED_IMPORTS],
  providers: [provideNativeDateAdapter()],
  templateUrl: './registro-maestros.html',
  styleUrl: './registro-maestros.scss',
})
export class RegistroMaestros implements OnInit {
  @Input() rol = '';
  @Input() datos_user: MaestroApi = {} as MaestroApi;

  private location = inject(Location);
  private maestrosService = inject(MaestrosService);
  private notificationService = inject(NotificationService);

  public maestro: RegistroMaestro = this.maestrosService.esquemaMaestro();
  public errors: ErroresFormulario = {};
  public editar = false;
  public enviando = false;
  public hide_1 = false;
  public hide_2 = false;
  public inputType_1: 'password' | 'text' = 'password';
  public inputType_2: 'password' | 'text' = 'password';
  public maxDate = new Date();

  public areas_investigacion: string[] = [
    'Desarrollo Web',
    'Programación',
    'Bases de datos',
    'Redes',
    'Matemáticas',
  ];

  public materias: string[] = [
    'Aplicaciones Web',
    'Programación 1',
    'Bases de datos',
    'Tecnologías Web',
    'Minería de datos',
    'Desarrollo móvil',
    'Estructuras de datos',
    'Administración de redes',
    'Ingeniería de Software',
    'Administración de S.O.',
  ];

  ngOnInit(): void {
    this.maestro.rol = this.rol || 'maestro';
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public registrar(): void {
    this.errors = this.maestrosService.validarMaestro(this.maestro, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const data = {
      ...this.maestro,
      rol: this.rol || 'maestro',
      fecha_nacimiento: this.formatearFecha(this.maestro.fecha_nacimiento as Date),
    };

    this.enviando = true;
    this.maestrosService.registrarMaestro(data).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Maestro registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el maestro'));
      },
    });
  }

  public actualizar(): void {}

  public checkboxChange(event: { checked: boolean }, materia: string): void {
    if (event.checked) {
      if (!this.maestro.materias_array.includes(materia)) {
        this.maestro.materias_array.push(materia);
      }
    } else {
      this.maestro.materias_array = this.maestro.materias_array.filter((item) => item !== materia);
    }
  }

  public revisarSeleccion(materia: string): boolean {
    return this.maestro.materias_array.includes(materia);
  }

  public soloLetras(event: KeyboardEvent): void {
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  private formatearFecha(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
