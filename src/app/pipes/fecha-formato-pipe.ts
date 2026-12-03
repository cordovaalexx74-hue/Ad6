import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'fechaFormato',
})
export class FechaFormatoPipe implements PipeTransform {
  transform(valor: string | Date | null | undefined, textoVacio: string = 'Próximamente'): string {
    if (!valor) return textoVacio;

    const fecha = new Date(valor);

    if (isNaN(fecha.getTime())) return textoVacio;

    return fecha.toLocaleDateString('es-EC', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
