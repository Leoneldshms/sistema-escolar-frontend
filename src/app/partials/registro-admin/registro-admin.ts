import { Location } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { DatosAdministrador, ErroresFormulario } from '../../interfaces/usuarios.interfaces';
import { AdministradoresService } from '../../services/administradores-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { SHARED_IMPORTS } from '../../shared/shared.imports';

@Component({
  selector: 'app-registro-admin',
  imports: [...SHARED_IMPORTS],
  templateUrl: './registro-admin.html',
  styleUrl: './registro-admin.scss',
})
export class RegistroAdmin implements OnInit {
  @Input() rol = '';
  @Input() datos_user: DatosAdministrador = {} as DatosAdministrador;

  private location = inject(Location);
  private administradoresService = inject(AdministradoresService);
  private notificationService = inject(NotificationService);

  public admin: DatosAdministrador = this.administradoresService.esquemaAdmin();
  public errors: ErroresFormulario = {};
  public editar = false;
  public enviando = false;
  public hide_1 = false;
  public hide_2 = false;
  public inputType_1: 'password' | 'text' = 'password';
  public inputType_2: 'password' | 'text' = 'password';

  ngOnInit(): void {
    this.admin.rol = this.rol || 'administrador';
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
    this.errors = this.administradoresService.validarAdmin(this.admin, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.admin.rol = this.rol || 'administrador';
    this.enviando = true;
    this.administradoresService.registrarAdmin(this.admin).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Administrador registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(
          mensajeError(error, 'Error al registrar el administrador')
        );
      },
    });
  }

  public actualizar(): void {}

  public soloLetras(event: KeyboardEvent): void {
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]$/.test(event.key)) {
      event.preventDefault();
    }
  }
}
