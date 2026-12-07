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
import {
  DatosModalEliminar,
  EliminarUsuarioModal,
} from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';
import { AuthService } from '../../services/auth-service';
import { AdministradoresService } from '../../services/administradores-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AdministradorApi, ParamsListado } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-admin-screen',
  imports: [...SHARED_IMPORTS, PageHeader, FiltrosListado],
  templateUrl: './admin-screen.html',
  styleUrl: './admin-screen.scss',
})
export class AdminScreen implements OnInit {
  private authService = inject(AuthService);
  private administradoresService = inject(AdministradoresService);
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
    'clave_admin',
    'nombre',
    'email',
    'rfc',
    'ocupacion',
    'editar',
    'eliminar',
  ];

  public dataSource = new MatTableDataSource<AdministradorApi>([]);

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
          this.administradoresService.obtenerListaAdmins(this.armarParams()).pipe(
            tap((response) => {
            this.actualizarDatos(response);
            }),
            catchError(() => {
              this.notificationService.error('No se pudo obtener la lista de administradores');
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => (this.cargando = false));

    this.obtenerAdmins();
  }

  public obtenerAdmins(): void {
    this.consulta$.next();
  }

  public aplicarFiltros(filtros: ParamsListado): void {
    this.filtros = filtros;
    this.pageIndex = 0;
    this.sincronizarUrl();
    this.obtenerAdmins();
  }

  public cambiarOrden(sort: Sort): void {
    this.orden = sort;
    this.pageIndex = 0;
    this.sincronizarUrl();
    this.obtenerAdmins();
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

  private actualizarDatos(datos: AdministradorApi[]): void {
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

  public goEditar(idUser: number): void {
    this.router.navigate(['registro-usuarios', 'administrador', idUser]);
  }

  public delete(idAdmin: number, idUsuario: number, nombre: string): void {
    if (idUsuario === Number(this.authService.getUserId())) {
      this.notificationService.error('No puedes eliminar tu propia cuenta de administrador');
      return;
    }

    this.dialog
      .open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
        data: { id: idAdmin, rol: 'administrador', nombre },
        panelClass: 'modal-eliminar',
        width: '420px',
        maxWidth: '92vw',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe((eliminado) => {
        if (eliminado) {
          this.notificationService.success('Administrador eliminado correctamente');
          this.obtenerAdmins();
        }
      });
  }
}
