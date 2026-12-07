import { Component, DestroyRef, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { ParamsListado } from '../../interfaces/usuarios.interfaces';
import { SHARED_IMPORTS } from '../../shared/shared.imports';

@Component({
  selector: 'app-filtros-listado',
  standalone: true,
  imports: [...SHARED_IMPORTS],
  templateUrl: './filtros-listado.html',
  styleUrl: './filtros-listado.scss',
})
export class FiltrosListado implements OnInit {
  private destroyRef = inject(DestroyRef);

  @Input() public placeholderBusqueda: string = 'Buscar...';
  @Input() public filtroExtraParam: string = '';
  @Input() public filtroExtraLabel: string = '';
  @Input() public mostrarEdad: boolean = true;
  @Input() public valoresIniciales: ParamsListado = {};
  @Output() public filtrosChange = new EventEmitter<ParamsListado>();

  public formulario = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    filtroExtra: new FormControl('', { nonNullable: true }),
    edad_min: new FormControl<string | number | null>(''),
    edad_max: new FormControl<string | number | null>(''),
  });

  public ngOnInit(): void {
    this.formulario.patchValue(
      {
        search: String(this.valoresIniciales['search'] ?? ''),
        filtroExtra: String(
          this.filtroExtraParam ? (this.valoresIniciales[this.filtroExtraParam] ?? '') : ''
        ),
        edad_min: this.valoresIniciales['edad_min'] ?? '',
        edad_max: this.valoresIniciales['edad_max'] ?? '',
      },
      { emitEvent: false }
    );

    this.formulario.valueChanges
      .pipe(
        debounceTime(300),
        map(() => this.obtenerParams()),
        distinctUntilChanged(
          (anterior, actual) => JSON.stringify(anterior) === JSON.stringify(actual)
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((params) => this.filtrosChange.emit(params));
  }

  public get hayFiltros(): boolean {
    return Object.keys(this.obtenerParams()).length > 0;
  }

  public limpiar(): void {
    this.formulario.reset({
      search: '',
      filtroExtra: '',
      edad_min: '',
      edad_max: '',
    });
  }

  private obtenerParams(): ParamsListado {
    const valores = this.formulario.getRawValue();
    const params: ParamsListado = {};

    this.agregarParam(params, 'search', valores.search);

    if (this.filtroExtraParam) {
      this.agregarParam(params, this.filtroExtraParam, valores.filtroExtra);
    }

    if (this.mostrarEdad) {
      this.agregarParam(params, 'edad_min', valores.edad_min);
      this.agregarParam(params, 'edad_max', valores.edad_max);
    }

    return params;
  }

  private agregarParam(
    params: ParamsListado,
    nombre: string,
    valor: string | number | null
  ): void {
    if (valor === null) {
      return;
    }

    const valorLimpio = typeof valor === 'string' ? valor.trim() : valor;
    if (valorLimpio !== '') {
      params[nombre] = valorLimpio;
    }
  }
}
