import { Component, DestroyRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginator } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { catchError, of, Subject, switchMap, tap } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { FiltrosListado } from '../../partials/filtros-listado/filtros-listado';
import { AuthService } from '../../services/auth-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AlumnoApi, ParamsListado } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-alumnos-screen',
  imports: [...SHARED_IMPORTS, PageHeader, FiltrosListado],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit {
  private authService = inject(AuthService);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;
  public filtros: ParamsListado = {};
  public orden: Sort = { active: '', direction: '' };
  private consulta$ = new Subject<void>();

  public displayedColumns: string[] = [
    'matricula',
    'nombre',
    'email',
    'fecha_nacimiento',
    'curp',
    'rfc',
    'edad',
    'telefono',
    'ocupacion',
    'editar',
    'eliminar',
  ];

  public dataSource = new MatTableDataSource<AlumnoApi>([]);

  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();

    this.consulta$
      .pipe(
        tap(() => (this.cargando = true)),
        switchMap(() =>
          this.alumnosService.obtenerListaAlumnos(this.armarParams()).pipe(
            tap((response) => {
              this.dataSource.data = response;
              this.dataSource.paginator?.firstPage();
            }),
            catchError(() => {
              this.notificationService.error('No se pudo obtener la lista de alumnos');
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => (this.cargando = false));

    this.obtenerAlumnos();
  }

  public obtenerAlumnos(): void {
    this.consulta$.next();
  }

  public aplicarFiltros(filtros: ParamsListado): void {
    this.filtros = filtros;
    this.obtenerAlumnos();
  }

  public cambiarOrden(sort: Sort): void {
    this.orden = sort;
    this.obtenerAlumnos();
  }

  public get hayFiltros(): boolean {
    return Object.keys(this.filtros).length > 0;
  }

  private armarParams(): ParamsListado {
    const params: ParamsListado = { ...this.filtros };
    if (this.orden.active && this.orden.direction) {
      params['ordering'] =
        this.orden.direction === 'desc' ? `-${this.orden.active}` : this.orden.active;
    }
    return params;
  }

  public goEditar(idAlumno: number, idUsuario: number): void {
    const userId = Number(this.authService.getUserId());

    if (this.rol === 'administrador' || (this.rol === 'alumno' && userId === idUsuario)) {
      this.router.navigate(['registro-usuarios', 'alumno', idAlumno]);
    } else {
      this.notificationService.error('No tienes permisos para editar este alumno');
    }
  }

  public delete(_idAlumno: number, _idUsuario: number): void {
    this.notificationService.error('La eliminación de alumnos aún no está disponible');
  }
}
