import { Location } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  DateAdapter,
  MAT_DATE_LOCALE,
  provideNativeDateAdapter,
} from '@angular/material/core';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import {
  AlumnoApi,
  ErroresFormulario,
  RegistroAlumno,
} from '../../interfaces/usuarios.interfaces';
import { AlumnosService } from '../../services/alumnos-service';
import { AuthService } from '../../services/auth-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { formatearFecha, soloLetras } from '../../shared/utils-formulario';
import { SHARED_IMPORTS } from '../../shared/shared.imports';

@Component({
  selector: 'app-registro-alumnos',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit {
  @Input() rol: string = '';
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;
  @Input() datos_user: AlumnoApi = {} as AlumnoApi;

  private location = inject(Location);
  private alumnosService = inject(AlumnosService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  public alumno: RegistroAlumno = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  public enviando: boolean = false;
  public cargando: boolean = false;
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: 'password' | 'text' = 'password';
  public inputType_2: 'password' | 'text' = 'password';
  public maxDate = new Date();
  public fechaVisual: Date | null = null;
  public soloLetras = soloLetras;

  ngOnInit(): void {
    this.alumno.rol = this.rol || 'alumno';
    if (this.editar) {
      this.cargarAlumno();
    }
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
    this.errors = this.alumnosService.validarAlumno(this.alumno, this.editar);
    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const data = {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: formatearFecha(this.alumno.fecha_nacimiento!),
    };

    this.enviando = true;
    this.alumnosService.registrarAlumno(data).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      },
    });
  }

  public actualizar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, true);
    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.alumnosService
      .actualizarAlumno({
        ...this.alumno,
        id: this.idUser,
        fecha_nacimiento: formatearFecha(this.alumno.fecha_nacimiento!),
      })
      .subscribe({
        next: () => {
          this.enviando = false;
          if (this.alumno.email === this.authService.getUserEmail()) {
            this.authService.actualizarNombreSesion(this.alumno.first_name, this.alumno.last_name);
          }
          this.notificationService.success('Alumno actualizado correctamente');
          this.regresar();
        },
        error: (error) => {
          this.enviando = false;
          this.notificationService.error(mensajeError(error, 'Error al actualizar el alumno'));
        },
      });
  }

  public changeFecha(event: MatDatepickerInputEvent<Date>): void {
    this.alumno.fecha_nacimiento = event.value;
  }

  private cargarAlumno(): void {
    this.cargando = true;
    this.alumnosService.obtenerAlumnoPorID(this.idUser).subscribe({
      next: (response) => {
        if (this.authService.isStudent() && response.user.id !== Number(this.authService.getUserId())) {
          this.notificationService.error('No tienes permisos para editar este alumno');
          this.cargando = false;
          this.regresar();
          return;
        }

        this.alumno = this.alumnosService.alumnoAFormulario(response);
        this.fechaVisual = this.alumno.fecha_nacimiento;
        this.cargando = false;
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(
          mensajeError(error, 'No se pudieron obtener los datos del alumno')
        );
        this.regresar();
      },
    });
  }
}
