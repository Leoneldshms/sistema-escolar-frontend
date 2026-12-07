import { Component, DestroyRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { MatDialog } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, Subject, switchMap, tap } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { FiltrosListado } from '../../partials/filtros-listado/filtros-listado';
import { AuthService } from '../../services/auth-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AlumnoApi, ParamsListado } from '../../interfaces/usuarios.interfaces';
import {
  DatosModalEliminar,
  EliminarUsuarioModal,
} from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';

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
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private dialog = inject(MatDialog);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;
  public filtros: ParamsListado = {};
  public orden: Sort = { active: '', direction: '' };
  public pageIndex: number = 0;
  public pageSize: number = 5;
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
      paginator.pageIndex = this.pageIndex;
      paginator.pageSize = this.pageSize;
      this.dataSource.paginator = paginator;
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    this.restaurarEstado();

    this.consulta$
      .pipe(
        tap(() => (this.cargando = true)),
        switchMap(() =>
          this.alumnosService.obtenerListaAlumnos(this.armarParams()).pipe(
            tap((response) => {
            this.actualizarDatos(response);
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
    this.pageIndex = 0;
    this.sincronizarUrl();
    this.obtenerAlumnos();
  }

  public cambiarOrden(sort: Sort): void {
    this.orden = sort;
    this.pageIndex = 0;
    this.sincronizarUrl();
    this.obtenerAlumnos();
  }

  public cambiarPagina(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.sincronizarUrl();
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

  private restaurarEstado(): void {
    const query = this.route.snapshot.queryParamMap;
    this.filtros = {};
    for (const campo of ['search', 'ocupacion', 'edad_min', 'edad_max']) {
      const valor = query.get(campo);
      if (valor !== null) {
        this.filtros[campo] = valor;
      }
    }

    const ordering = query.get('ordering') ?? '';
    this.orden = ordering
      ? {
          active: ordering.startsWith('-') ? ordering.slice(1) : ordering,
          direction: ordering.startsWith('-') ? 'desc' : 'asc',
        }
      : { active: '', direction: '' };
    const pageIndex = Number(query.get('page'));
    const pageSize = Number(query.get('pageSize'));
    this.pageIndex = Number.isInteger(pageIndex) && pageIndex >= 0 ? pageIndex : 0;
    this.pageSize = [5, 10, 20].includes(pageSize) ? pageSize : 5;
  }

  private sincronizarUrl(): void {
    const ordering = this.orden.active && this.orden.direction
      ? (this.orden.direction === 'desc' ? `-${this.orden.active}` : this.orden.active)
      : null;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        ...this.filtros,
        ordering,
        page: this.pageIndex,
        pageSize: this.pageSize,
      },
      replaceUrl: true,
    });
  }

  private actualizarDatos(datos: AlumnoApi[]): void {
    const paginaAnterior = this.pageIndex;
    const ultimaPagina = Math.max(Math.ceil(datos.length / this.pageSize) - 1, 0);
    this.pageIndex = Math.min(this.pageIndex, ultimaPagina);
    if (this.dataSource.paginator) {
      this.dataSource.paginator.pageIndex = this.pageIndex;
    }
    this.dataSource.data = datos;
    if (this.pageIndex !== paginaAnterior) {
      this.sincronizarUrl();
    }
  }

  public goEditar(idAlumno: number, idUsuario: number): void {
    const userId = Number(this.authService.getUserId());

    if (this.rol === 'administrador' || (this.rol === 'alumno' && userId === idUsuario)) {
      this.router.navigate(['registro-usuarios', 'alumno', idAlumno]);
    } else {
      this.notificationService.error('No tienes permisos para editar este alumno');
    }
  }

  public delete(idAlumno: number, idUsuario: number, nombre: string): void {
    const esPropioRegistro = idUsuario === Number(this.authService.getUserId());
    if (this.rol !== 'administrador' && !(this.rol === 'alumno' && esPropioRegistro)) {
      this.notificationService.error('No tienes permisos para eliminar este alumno');
      return;
    }

    this.dialog
      .open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
        data: { id: idAlumno, rol: 'alumno', nombre },
        panelClass: 'modal-eliminar',
        width: '420px',
        maxWidth: '92vw',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe((eliminado) => {
        if (!eliminado) {
          return;
        }

        if (esPropioRegistro) {
          this.authService.destroyUser();
          this.notificationService.success('Tu cuenta fue eliminada correctamente');
          this.router.navigate(['/login']);
          return;
        }

        this.notificationService.success('Alumno eliminado correctamente');
        this.obtenerAlumnos();
      });
  }
}
