// 1. LISTAS DE CATEGORÍAS GENÉRICAS POR DEFECTO
const categoriasIngresoDefault = [
    "Salario",
    "Negocio / Independiente",
    "Otros"
];

const categoriasGastosDefault = [
    "Alimentación",
    "Vivienda",
    "Servicios",
    "Transporte",
    "Salud",
    "Pago de obligación (Deuda)",
    "Entretenimiento",
    "Otros"
];

let categoriasIngreso = [...categoriasIngresoDefault];
let categoriasGastos = [...categoriasGastosDefault];

// 2. CONECTAMOS CON LOS MENÚS DEL HTML
const selectTipo = document.getElementById('tipo');
const selectCategoria = document.getElementById('categoria');

// 3. FUNCIÓN PARA LLENAR EL MENÚ DE CATEGORÍAS
function cargarCategorias() {
    // Limpiamos las opciones anteriores para que no se acumulen
    selectCategoria.innerHTML = "";

    // Decidímos qué lista usar según lo que eligió el usuario
    let listaActual;
    if (selectTipo.value === "ingreso") {
        listaActual = categoriasIngreso;
    } else {
        listaActual = categoriasGastos;
    }

    // Recorremos la lista y creamos una etiqueta <option> por cada elemento
  listaActual.forEach(function(item) {
    const opcion = document.createElement('option');
    opcion.value = item;
    opcion.textContent = item;
    selectCategoria.appendChild(opcion);
  });
}

// 4. ESCUCHAMOS CUÁNDO EL USUARIO CAMBIA ENTRE INGRESO Y GASTO
selectTipo.addEventListener('change', cargarCategorias);

// 5. EJECUTAMOS LA FUNCIÓN UNA VEZ AL ABRIR LA PÁGINA
cargarCategorias();

// 6. LISTA DONDE SE GUARDARÁN TODOS LOS MOVIMIENTOS
let movimientos = [];

// 7. CONECTAMOS CON EL FORMULARIO, LA LISTA Y LAS 3 TARJETAS
const formMovimiento = document.getElementById('form-movimiento');
const listaMovimientos = document.getElementById('lista-movimientos');
const textoSaldo = document.getElementById('saldo-disponible');
const textoIngresos = document.getElementById('total-ingresos');
const textoGastos = document.getElementById('total-gastos');

// 8. ESCUCHAMOS CUANDO EL USUARIO GUARDA UN MOVIMIENTO
formMovimiento.addEventListener('submit', function(evento) {
 evento.preventDefault();

 const tipo = selectTipo.value;
 const categoria = selectCategoria.value;
 const monto = Number(document.getElementById('monto').value);
 const descripcion = document.getElementById('descripcion').value.trim();

 // Creamos el objeto del movimiento
 const nuevoMovimiento = {
    id: Date.now(),
    tipo: tipo,
    categoria: categoria,
    monto: monto,
    descripcion: descripcion || "Sin descripción",
    fecha: new Date().toLocaleDateString('es-CO')
 };

 // Lo metemos en nuestra lista
 movimientos.push(nuevoMovimiento);
 localStorage.setItem('mis_movimientos', JSON.stringify(movimientos));
 guardarEnNube();

 // Actualizamos los números y el historial en pantalla
 actualizarPantalla();

 // Limpiamos el formulario y recargamos las categorías
 formMovimiento.reset();
 cargarCategorias();
});

// Conectar el filtro de mes principal
const filtroMes = document.getElementById('filtro-mes');
const fechaHoy = new Date();
filtroMes.value = `${fechaHoy.getFullYear()}-${String(fechaHoy.getMonth() + 1).padStart(2, '0')}`;

// Cada vez que cambies el mes, se actualiza toda la pantalla
filtroMes.addEventListener('change', actualizarPantalla);

// 9. FUNCIÓN PARA CALCULAR TOTALES Y PINTAR EL HISTORIAL
function actualizarPantalla() {
  listaMovimientos.innerHTML = '';

  // 1. SALDO DISPONIBLE REAL (suma TODO el historial, sin importar el mes)
  let ingresosGlobales = 0;
  let gastosGlobales = 0;

  movimientos.forEach(function(mov) {
    if (mov.tipo === "ingreso") {
      ingresosGlobales += mov.monto;
    } else {
      gastosGlobales += mov.monto;
    }
  });

  const saldoDisponibleReal = ingresosGlobales - gastosGlobales;

  // 2. INGRESOS, GASTOS Y LISTA SOLO DEL MES SELECCIONADO
  const mesSeleccionado = filtroMes.value;
  let ingresosMes = 0;
  let gastosMes = 0;

  const movimientosDelMes = movimientos.filter(function(mov) {
    return obtenerAnioMes(mov.fecha) === mesSeleccionado;
  });

  if (movimientosDelMes.length === 0) {
    const vacio = document.createElement('li');
    vacio.textContent = 'No hay movimientos registrados en este mes.';
    listaMovimientos.appendChild(vacio);
  } else {
    // Agrupamos los movimientos del mes por fecha y sumamos los totales del mes
    const gruposPorDia = {};

    movimientosDelMes.forEach(function(mov) {
      if (mov.tipo === "ingreso") {
        ingresosMes += mov.monto;
      } else {
        gastosMes += mov.monto;
      }

      if (!gruposPorDia[mov.fecha]) {
        gruposPorDia[mov.fecha] = [];
      }
      gruposPorDia[mov.fecha].push(mov);
    });

    // Ordenamos los días del más reciente al más antiguo
    const fechasOrdenadas = Object.keys(gruposPorDia).sort(function(a, b) {
      const diaA = parseInt(a.split('/')[0], 10) || 0;
      const diaB = parseInt(b.split('/')[0], 10) || 0;
      return diaB - diaA;
    });

    // Creamos un desplegable (<details>) por cada día
    fechasOrdenadas.forEach(function(fecha) {
      const movsDelDia = gruposPorDia[fecha];

      const liGrupo = document.createElement('li');
      liGrupo.className = 'grupo-dia';

      const details = document.createElement('details');

      const summary = document.createElement('summary');
      summary.className = 'titulo-dia';
      const etiquetaCant = movsDelDia.length === 1 ? '1 movimiento' : `${movsDelDia.length} movimientos`;
      summary.textContent = `📅 ${fecha} (${etiquetaCant})`;

      const ulDia = document.createElement('ul');
      ulDia.className = 'lista-dia';

      movsDelDia.forEach(function(mov) {
        const item = document.createElement('li');
        const signo = mov.tipo === "ingreso" ? "+" : "-";

        const textoMov = document.createElement('span');
        textoMov.textContent = `${mov.categoria} (${mov.descripcion}): ${signo}$${mov.monto.toLocaleString('es-CO')}`;

        // Contenedor para los botones (Editar y Eliminar)
        const contenedorBotones = document.createElement('div');
        contenedorBotones.className = 'acciones-mov';

        // Botón Editar
        const btnEditarMov = document.createElement('button');
        btnEditarMov.className = 'btn-editar';
        btnEditarMov.textContent = 'Editar';
        btnEditarMov.addEventListener('click', function() {
          editarMovimiento(mov.id);
        });

        // Botón Eliminar
        const btnEliminarMov = document.createElement('button');
        btnEliminarMov.className = 'btn-eliminar';
        btnEliminarMov.textContent = 'X';
        btnEliminarMov.addEventListener('click', function() {
          eliminarMovimiento(mov.id);
        });

        contenedorBotones.appendChild(btnEditarMov);
        contenedorBotones.appendChild(btnEliminarMov);

        item.appendChild(textoMov);
        item.appendChild(contenedorBotones);

        ulDia.appendChild(item);
      });

      details.appendChild(summary);
      details.appendChild(ulDia);
      liGrupo.appendChild(details);
      listaMovimientos.appendChild(liGrupo);
    });
  }
     // Creamos el renglón para el historial
      const item = document.createElement('li');
      const signo = mov.tipo === "ingreso" ? "+" : "-";

      const textoMov = document.createElement('span');
      textoMov.textContent = `${mov.fecha} | ${mov.categoria} (${mov.descripcion}): ${signo}$${mov.monto.toLocaleString('es-CO')}`;

      // Contenedor para los botones (Editar y Eliminar)
      const contenedorBotones = document.createElement('div');
      contenedorBotones.className = 'acciones-mov';

      // Botón Editar
      const btnEditarMov = document.createElement('button');
      btnEditarMov.className = 'btn-editar';
      btnEditarMov.textContent = 'Editar';
      btnEditarMov.addEventListener('click', function() {
        editarMovimiento(mov.id);
      });

      // Botón Eliminar
      const btnEliminarMov = document.createElement('button');
      btnEliminarMov.className = 'btn-eliminar';
      btnEliminarMov.textContent = 'X';
      btnEliminarMov.addEventListener('click', function() {
        eliminarMovimiento(mov.id);
      });

      contenedorBotones.appendChild(btnEditarMov);
      contenedorBotones.appendChild(btnEliminarMov);

      item.appendChild(textoMov);
      item.appendChild(contenedorBotones);

      listaMovimientos.appendChild(item);
    });
  }

  // 3. ACTUALIZAMOS LAS 3 TARJETAS DE ARRIBA
  textoIngresos.textContent = `$${ingresosMes.toLocaleString('es-CO')}`;
  textoGastos.textContent = `$${gastosMes.toLocaleString('es-CO')}`;
  textoSaldo.textContent = `$${saldoDisponibleReal.toLocaleString('es-CO')}`;
  actualizarResumenCategorias(movimientosDelMes, gastosMes);
}

// 11. LISTA DE DEUDAS (Cargar lo guardado o empieza vacía
let deudas = [];

// 12. CONECTAMOS CON EL FORMULARIO Y EL CONTENEDOR DE DEUDAS
const formDeuda = document.getElementById('form-deuda');
const listaDeudas = document.getElementById('lista-deudas');

// 13. GUARDAR UNA NUEVA DEUDA
formDeuda.addEventListener('submit' , function(evento) {
    evento.preventDefault();

    const nombre = document.getElementById('nombre-deuda').value.trim();
    const total = Number(document.getElementById('total-deuda').value);
    const valorCuota = Number(document.getElementById('valor-cuota').value);
    const cuotasTotales = Number(document.getElementById('cantidad-cuotas').value);

    const nuevaDeuda = {
        id: Date.now(),
        nombre: nombre,
        total: total,
        saldoPendiente: total,
        valorCuota: valorCuota,
        cuotasTotales: cuotasTotales,
        cuotasPagadas: 0
    };

    deudas.push(nuevaDeuda);
    localStorage.setItem('mis_deudas', JSON.stringify(deudas));
    guardarEnNube();

    mostrarDeudas();
    formDeuda.reser();

});

// 14. MOSTRAR LAS TARJETAS DE DEUDAS EN PANTALLA

function mostrarDeudas () {
    listaDeudas.innerHTML = "";

    deudas.forEach(function(deuda) {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-deuda';

        // Creamos la información de la deuda
        const info = document.createElement('div');
        info.className = 'info-deuda';
        info.innerHTML = `
          <h4>${deuda.nombre}</h4>
          <p>Saldo pendiente: <strong>$${deuda.saldoPendiente.toLocaleString('es-CO')}</strong> (de $${deuda.total.toLocaleString('es-CO')})</p>
          <p>Cuota: $${deuda.valorCuota.toLocaleString('es-CO')} | Progreso: ${deuda.cuotasPagadas} de ${deuda.cuotasTotales} cuotas</p>
        `;

        tarjeta.appendChild(info);

        // Si todavía debe dinero, mostramos el botón de pagar
const acciones = document.createElement('div');
    acciones.className = 'acciones-deuda';

    if (deuda.saldoPendiente > 0 && deuda.cuotasPagadas < deuda.cuotasTotales) {
      const btnPagar = document.createElement('button');
      btnPagar.className = 'btn-pagar';
      btnPagar.textContent = 'Pagar Cuota';
      btnPagar.addEventListener('click', function() {
        pagarCuota(deuda.id);
      });
      acciones.appendChild(btnPagar);
    } else {
      const estado = document.createElement('strong');
      estado.textContent = '¡Deuda Pagada!';
      acciones.appendChild(estado);
    }

    // Botón para eliminar la deuda
    const btnEliminar = document.createElement('button');
    btnEliminar.className = 'btn-eliminar';
    btnEliminar.textContent = 'Eliminar';
    btnEliminar.addEventListener('click', function() {
      eliminarDeuda(deuda.id);
    });
    acciones.appendChild(btnEliminar);

    tarjeta.appendChild(acciones);

        listaDeudas.appendChild(tarjeta);
    });
}

// 15. PAGAR UNA CUOTA Y REGISTRARLA COMO GASTO DEL MES
function pagarCuota(idDeuda) {
    // Buscamos la deuda exacta por su ID
    const deuda = deudas.find(function(item) {
        return item.id === idDeuda;
    });

    if (!deuda) return;

    // Actualizamos las cuotas y el saldo pendiente
    deuda.cuotasPagadas = deuda.cuotasPagadas + 1;
    deuda.saldoPendiente = deuda.saldoPendiente - deuda.valorCuota;

    // Evitamos que el saldo quede en negativo
    if (deuda.saldoPendiente < 0) {
        deuda.saldoPendiente = 0;
    }

    // Registramos automáticamente el pago como un Gasto en movimientos
    const gastoDeuda = {
        id: Date.now(),
        tipo: "gasto",
        categoria: "Pago de obligación (Deuda)",
        monto: deuda.valorCuota,
        descripcion: `Cuota ${deuda.cuotasPagadas}/${deuda.cuotasTotales} - ${deuda.nombre}`,
        fecha: new Date().toLocaleDateString('es-CO')
    };

    movimientos.push(gastoDeuda);

    // Guardamos ambas listas en localStorage
    localStorage.setItem('mis_deudas', JSON.stringify(deudas));
    localStorage.setItem('mis_movimientos', JSON.stringify(movimientos));
    guardarEnNube();

    // Actualizamos toda la pantalla
    mostrarDeudas();
    actualizarPantalla();
}

// 17. ELIMINAR UNA DEUDA
function eliminarDeuda(idDeuda) {
  const seguro = confirm('¿Seguro que deseas eliminar esta deuda?');
  if (!seguro) return;

  deudas = deudas.filter(function(item) {
    return item.id !== idDeuda;
  });

  localStorage.setItem('mis_deudas', JSON.stringify(deudas));
  guardarEnNube();
  mostrarDeudas();
}

// 16. MOSTRAR DEUDAS GUARDADAS AL ABRIR LA PÁGINA
mostrarDeudas();

// 18. ELIMINAR UN MOVIMIENTO
function eliminarMovimiento(idMovimiento) {
  const seguro = confirm('¿Seguro que deseas eliminar este movimiento?');
  if (!seguro) return;

  movimientos = movimientos.filter(function(item) {
    return item.id !== idMovimiento;
  });

  localStorage.setItem('mis_movimientos', JSON.stringify(movimientos));
  guardarEnNube();
  actualizarPantalla();
}

// =========================================
// 19. EXPORTAR EXCEL CONTABLE DEL MES
// =========================================
const inputMesExportar = document.getElementById('mes-exportar');
const btnExportarExcel = document.getElementById('btn-exportar-excel');

// Poner automáticamente el mes actual (ej: "2026-12")
const hoy = new Date();
const mesActualTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
inputMesExportar.value = mesActualTexto;

// Función auxiliar para saber a qué "AAAA-MM" pertenece una fecha
function obtenerAnioMes(fechaTexto) {
  if (!fechaTexto) return "";
  // Si viene como "2026-12-02"
  if (fechaTexto.includes('-')) {
    return fechaTexto.slice(0, 7);
  }
  // Si viene como "2/12/2026" o "02/12/2026"
  if (fechaTexto.includes('/')) {
    const partes = fechaTexto.split('/');
    if (partes.length === 3) {
      const mes = partes[1].padStart(2, '0');
      const anio = partes[2];
      return `${anio}-${mes}`;
    }
  }
  return "";
}

function exportarExcelMes() {
  const mesElegido = inputMesExportar.value; // Ej: "2026-12"
  if (!mesElegido) {
    alert('Por favor selecciona un mes.');
    return;
  }

  // 1. Filtramos solo los movimientos de ese mes
  const movsDelMes = movimientos.filter(function(mov) {
    return obtenerAnioMes(mov.fecha) === mesElegido;
  });

  if (movsDelMes.length === 0) {
    alert(`No hay movimientos registrados para el mes ${mesElegido}.`);
    return;
  }

  // 2. Calculamos totales generales y totales por categoría
  let totalIngresos = 0;
  let totalGastos = 0;
  const resumenCategorias = {};

  movsDelMes.forEach(function(mov) {
    if (mov.tipo === 'ingreso') {
      totalIngresos += mov.monto;
    } else {
      totalGastos += mov.monto;
    }

    const clave = `${mov.tipo.toUpperCase()} - ${mov.categoria}`;
    if (!resumenCategorias[clave]) {
      resumenCategorias[clave] = 0;
    }
    resumenCategorias[clave] += mov.monto;
  });

  const saldoMes = totalIngresos - totalGastos;

  // --- HOJA 1: RESUMEN CONTABLE ---
  const datosResumen = [
    { Concepto: 'Periodo Contable', Valor: mesElegido },
    { Concepto: 'Fecha de generación', Valor: new Date().toLocaleDateString('es-CO') },
    { Concepto: '', Valor: '' },
    { Concepto: 'TOTAL INGRESOS', Valor: totalIngresos },
    { Concepto: 'TOTAL GASTOS', Valor: totalGastos },
    { Concepto: 'SALDO NETO DEL MES', Valor: saldoMes },
    { Concepto: '', Valor: '' },
    { Concepto: '--- DETALLE POR CATEGORÍA ---', Valor: '' }
  ];

  Object.keys(resumenCategorias).forEach(function(cat) {
    datosResumen.push({
      Concepto: cat,
      Valor: resumenCategorias[cat]
    });
  });

  // --- HOJA 2: LIBRO DE MOVIMIENTOS ---
  const datosMovimientos = movsDelMes.map(function(mov) {
    return {
      Fecha: mov.fecha,
      Tipo: mov.tipo === 'ingreso' ? 'Ingreso' : 'Gasto',
      Categoría: mov.categoria,
      Descripción: mov.descripcion,
      Ingreso: mov.tipo === 'ingreso' ? mov.monto : 0,
      Gasto: mov.tipo === 'gasto' ? mov.monto : 0
    };
  });

  // Fila final de totales en la hoja de movimientos
  datosMovimientos.push({
    Fecha: '',
    Tipo: '',
    Categoría: '',
    Descripción: 'TOTALES DEL MES',
    Ingreso: totalIngresos,
    Gasto: totalGastos
  });

  // --- HOJA 3: ESTADO DE DEUDAS ---
  const datosDeudas = deudas.map(function(d) {
    return {
      Obligación: d.nombre,
      'Total Inicial': d.total,
      'Valor Cuota': d.valorCuota,
      'Cuotas Pagadas': d.cuotasPagadas,
      'Cuotas Totales': d.cuotasTotales,
      'Saldo Pendiente': d.saldoPendiente,
      Estado: d.saldoPendiente <= 0 ? 'Pagada' : 'Activa'
    };
  });

  // 3. Creamos el libro de Excel y agregamos las 3 hojas
  const libro = XLSX.utils.book_new();

  const hojaResumen = XLSX.utils.json_to_sheet(datosResumen);
  const hojaMovimientos = XLSX.utils.json_to_sheet(datosMovimientos);
  const hojaDeudas = XLSX.utils.json_to_sheet(
    datosDeudas.length > 0 ? datosDeudas : [{ Mensaje: 'Sin deudas registradas' }]
  );

  // Ajustamos anchos de columnas para que no salgan apretadas
  hojaResumen['!cols'] = [{ wch: 35 }, { wch: 18 }];
  hojaMovimientos['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 30 }, { wch: 15 }, { wch: 15 }];
  hojaDeudas['!cols'] = [{ wch: 24 }, { wch: 15 }, { wch: 15 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 12 }];

  XLSX.utils.book_append_sheet(libro, hojaResumen, 'Resumen');
  XLSX.utils.book_append_sheet(libro, hojaMovimientos, 'Movimientos');
  XLSX.utils.book_append_sheet(libro, hojaDeudas, 'Deudas');

  // 4. Descargamos el archivo .xlsx
  XLSX.writeFile(libro, `Contabilidad_${mesElegido}.xlsx`);
}

btnExportarExcel.addEventListener('click', exportarExcelMes);

// =========================================
// 20. COPIA DE SEGURIDAD Y RESTAURACIÓN (.JSON)
// =========================================
const btnExportarJson = document.getElementById('btn-exportar-json');
const inputImportarJson = document.getElementById('input-importar-json');

// 1. EXPORTAR (Guardar respaldo)
function exportarRespaldo() {
  const respaldo = {
    fechaRespaldo: new Date().toISOString(),
    movimientos: movimientos,
    deudas: deudas
  };

  // Convertimos el objeto a texto JSON ordenado
  const textoJson = JSON.stringify(respaldo, null, 2);
  const archivo = new Blob([textoJson], { type: 'application/json' });
  const url = URL.createObjectURL(archivo);

  // Creamos un enlace temporal para disparar la descarga
  const enlace = document.createElement('a');
  const fechaCorta = new Date().toISOString().slice(0, 10);
  enlace.href = url;
  enlace.download = `respaldo_finanzas_${fechaCorta}.json`;
  enlace.click();

  URL.revokeObjectURL(url);
}

// 2. IMPORTAR (Cargar respaldo)
function importarRespaldo(evento) {
  const archivo = evento.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();

  lector.onload = function(e) {
    try {
      const datos = JSON.parse(e.target.result);

      // Verificamos que el archivo sí tenga la estructura correcta
      if (!Array.isArray(datos.movimientos) || !Array.isArray(datos.deudas)) {
        alert('El archivo seleccionado no es un respaldo válido.');
        return;
      }

      const confirmar = confirm(
        `Se encontraron ${datos.movimientos.length} movimientos y ${datos.deudas.length} deudas. ¿Deseas reemplazar los datos actuales?`
      );

      if (!confirmar) return;

      // Actualizamos los arreglos en memoria
      movimientos = datos.movimientos;
      deudas = datos.deudas;

      // Guardamos en localStorage (verifica que tus claves se llamen así)
      localStorage.setItem('mis_movimientos', JSON.stringify(movimientos));
      localStorage.setItem('mis_deudas', JSON.stringify(deudas));
      guardarEnNube();

      // Redibujamos toda la pantalla
      actualizarPantalla();
      mostrarDeudas();

      alert('¡Respaldo restaurado con éxito!');
    } catch (error) {
      alert('Error al leer el archivo. Asegúrate de subir un .json válido.');
    }
  };

  lector.readAsText(archivo);
  // Limpiamos el input para permitir cargar el mismo archivo de nuevo si hace falta
  evento.target.value = '';
}

btnExportarJson.addEventListener('click', exportarRespaldo);
inputImportarJson.addEventListener('change', importarRespaldo);

// =========================================
// 21. EDITAR MOVIMIENTO EXISTENTE
// =========================================
function editarMovimiento(id) {
  const mov = movimientos.find(function(m) {
    return m.id === id;
  });

  if (!mov) return;

  // Pedimos la nueva descripción (mostrando la actual por defecto)
  const nuevaDesc = prompt('Editar descripción:', mov.descripcion);
  if (nuevaDesc === null) return; // Si el usuario presiona Cancelar, salimos

  // Pedimos el nuevo monto (mostrando el actual por defecto)
  const nuevoMontoTexto = prompt('Editar monto (solo números):', mov.monto);
  if (nuevoMontoTexto === null) return;

  const nuevoMonto = Number(nuevoMontoTexto);

  if (isNaN(nuevoMonto) || nuevoMonto <= 0) {
    alert('Por favor ingresa un monto válido mayor a 0.');
    return;
  }

  // Actualizamos los datos del movimiento
  mov.descripcion = nuevaDesc.trim() || mov.descripcion;
  mov.monto = nuevoMonto;

  // Guardamos en localStorage y actualizamos la pantalla
  localStorage.setItem('mis_movimientos', JSON.stringify(movimientos));
  guardarEnNube();
  actualizarPantalla();
}

// =========================================
// 22. RESUMEN VISUAL POR CATEGORÍAS
// =========================================
const contenedorCategorias = document.getElementById('resumen-categorias');

function actualizarResumenCategorias(movimientosDelMes, gastosMes) {
  if (!contenedorCategorias) return;
  contenedorCategorias.innerHTML = '';

  if (gastosMes === 0) {
    contenedorCategorias.innerHTML = '<p style="color: var(--texto-secundario); font-size: 0.9rem;">No hay gastos registrados en este mes.</p>';
    return;
  }

  // 1. Sumamos cuánto se gastó en cada categoría
  const totales = {};
  movimientosDelMes.forEach(function(mov) {
    if (mov.tipo !== "ingreso") {
      if (!totales[mov.categoria]) {
        totales[mov.categoria] = 0;
      }
      totales[mov.categoria] += mov.monto;
    }
  });

  // 2. Ordenamos de mayor a menor gasto
  const categoriasOrdenadas = Object.entries(totales).sort(function(a, b) {
    return b[1] - a[1];
  });

  // 3. Dibujamos cada barra con su porcentaje
  categoriasOrdenadas.forEach(function([categoria, monto]) {
    const porcentaje = Math.round((monto / gastosMes) * 100);

    const item = document.createElement('div');
    item.className = 'item-categoria';

    item.innerHTML = `
      <div class="info-categoria">
        <span>${categoria}</span>
        <span>$${monto.toLocaleString('es-CO')} (${porcentaje}%)</span>
      </div>
      <div class="barra-fondo">
        <div class="barra-progreso" style="width: ${porcentaje}%;"></div>
      </div>
    `;

    contenedorCategorias.appendChild(item);
  });
}
// =========================================
// 23. FIREBASE: CONFIGURACIÓN Y AUTENTICACIÓN
// =========================================
// Import the functions you need from the SDKs you need
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDT_CjKGbFkDBBE020mPgJKG6rHPyeF898",
  authDomain: "control-financiero-151e3.firebaseapp.com",
  databaseURL: "https://control-financiero-151e3-default-rtdb.firebaseio.com",
  projectId: "control-financiero-151e3",
  storageBucket: "control-financiero-151e3.firebasestorage.app",
  messagingSenderId: "944474771008",
  appId: "1:944474771008:web:be3d3ffc9dfc4cfbee59a5"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();

// Elementos de la pantalla de acceso
const pantallaAuth = document.getElementById('pantalla-auth');
const appPrincipal = document.getElementById('app-principal');
const inputEmail = document.getElementById('auth-email');
const inputPassword = document.getElementById('auth-password');
const authMensaje = document.getElementById('auth-mensaje');
const btnIniciarSesion = document.getElementById('btn-iniciar-sesion');
const btnRegistrarse = document.getElementById('btn-registrarse');
const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
const textoUsuarioActual = document.getElementById('usuario-actual');

let usuarioConectado = null;

// Crear cuenta nueva
btnRegistrarse.addEventListener('click', function() {
  const email = inputEmail.value.trim();
  const password = inputPassword.value;
  authMensaje.textContent = '';

  if (!email || password.length < 6) {
    authMensaje.textContent = 'Ingresa un correo válido y una contraseña de al menos 6 caracteres.';
    return;
  }

  auth.createUserWithEmailAndPassword(email, password)
    .catch(function(error) {
      authMensaje.textContent = 'Error al registrar: ' + error.message;
    });
});

// Iniciar sesión
btnIniciarSesion.addEventListener('click', function() {
  const email = inputEmail.value.trim();
  const password = inputPassword.value;
  authMensaje.textContent = '';

  auth.signInWithEmailAndPassword(email, password)
    .catch(function(error) {
      authMensaje.textContent = 'Correo o contraseña incorrectos.';
    });
});

// Cerrar sesión
btnCerrarSesion.addEventListener('click', function() {
  auth.signOut();
});

// Detector automático de sesión (se dispara al abrir la página, al entrar o al salir)
// Función para guardar movimientos y deudas en la nube del usuario actual
function guardarEnNube() {
  if (!usuarioConectado) return;

  db.ref('usuarios/' + usuarioConectado.uid).set({
    movimientos: movimientos,
    deudas: deudas,
    categoriasIngreso: categoriasIngreso,
    categoriasGastos: categoriasGastos
  }).catch(function(error) {
    console.error('Error al guardar en la nube:', error);
  });
}

// Función para cargar los datos del usuario desde Firebase en tiempo real
function cargarDatosUsuario(uid) {
  db.ref('usuarios/' + uid).on('value', function(snapshot) {
    const datos = snapshot.val();

    if (datos) {
      movimientos = datos.movimientos || [];
      deudas = datos.deudas || [];
    } else {
      movimientos = [];
      deudas = [];
    }

    if (datos) {
      movimientos = datos.movimientos || [];
      deudas = datos.deudas || [];
      categoriasIngreso = datos.categoriasIngreso || [...categoriasIngresoDefault]; // <-- nueva
      categoriasGastos = datos.categoriasGastos || [...categoriasGastosDefault];    // <-- nueva
    } else {
      movimientos = [];
      deudas = [];
      categoriasIngreso = [...categoriasIngresoDefault]; // <-- nueva
      categoriasGastos = [...categoriasGastosDefault];   // <-- nueva
    }

    document.getElementById('tipo').dispatchEvent(new Event('change')); // <-- nueva

    actualizarPantalla();
    mostrarDeudas();
  });
}

// Detector automático de sesión
auth.onAuthStateChanged(function(user) {
  if (user) {
    usuarioConectado = user;
    pantallaAuth.style.display = 'none';
    appPrincipal.style.display = 'block';
    textoUsuarioActual.textContent = `Sesión: ${user.email}`;

    // Cargamos los datos privados de ESTE usuario desde la nube
    cargarDatosUsuario(user.uid);
  } else {
    // Si había un usuario conectado, dejamos de escuchar su base de datos
    if (usuarioConectado) {
      db.ref('usuarios/' + usuarioConectado.uid).off();
    }

    usuarioConectado = null;
    movimientos = [];
    deudas = [];
    pantallaAuth.style.display = 'flex';
    appPrincipal.style.display = 'none';
    inputPassword.value = '';
    actualizarPantalla();
    mostrarDeudas();
  }
});

// Personalizar categorías (Agregar y Eliminar)
const btnAgregarCategoria = document.getElementById('btn-agregar-categoria');
const btnEliminarCategoria = document.getElementById('btn-eliminar-categoria');

btnAgregarCategoria.addEventListener('click', function() {
  const tipoActual = document.getElementById('tipo').value;
  const nuevaCat = prompt('Escribe el nombre de la nueva categoría:');

  if (!nuevaCat || !nuevaCat.trim()) return;
  const nombreLimpio = nuevaCat.trim();

  const lista = tipoActual === 'ingreso' ? categoriasIngreso : categoriasGastos;

  // Evitar duplicados (sin importar mayúsculas/minúsculas)
  if (lista.some(cat => cat.toLowerCase() === nombreLimpio.toLowerCase())) {
    alert('Esa categoría ya existe.');
    return;
  }

  lista.push(nombreLimpio);
  guardarEnNube();

  // Refresca el desplegable y selecciona la categoría recién creada
  document.getElementById('tipo').dispatchEvent(new Event('change'));
  document.getElementById('categoria').value = nombreLimpio;
});

btnEliminarCategoria.addEventListener('click', function() {
  const tipoActual = document.getElementById('tipo').value;
  const selectCat = document.getElementById('categoria');
  const catSeleccionada = selectCat.value;

  if (!catSeleccionada) return;
  if (catSeleccionada === 'Otros' || catSeleccionada === 'Pago de obligación (Deuda)') {
    alert('Esta categoría base no se puede eliminar.');
    return;
  }

  if (!confirm(`¿Eliminar la categoría "${catSeleccionada}"?`)) return;

  if (tipoActual === 'ingreso') {
    categoriasIngreso = categoriasIngreso.filter(c => c !== catSeleccionada);
  } else {
    categoriasGastos = categoriasGastos.filter(c => c !== catSeleccionada);
  }

  guardarEnNube();
  document.getElementById('tipo').dispatchEvent(new Event('change'));
});

actualizarPantalla();
