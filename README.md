# Store API

API REST para gestionar una tienda: empresas, categorías, productos y ventas. Está hecha con **Node.js, Express 5, Sequelize y MariaDB**.

> 🚧 **Proyecto en desarrollo.** Ya están implementados los módulos de empresas, categorías, productos, autenticación JWT y ventas por caja.

## Tecnologías

- **Node.js** + **Express 5**
- **Sequelize** (ORM) + **MariaDB 12.3 LTS**
- **Joi** para validar los datos de entrada
- Migraciones SQL propias con un script de ejecución

## Arquitectura

```
src/
├── config/        # configuración leída de variables de entorno
├── controllers/   # lógica de cada endpoint
├── decorators/    # dan forma a la respuesta que devuelve la API
├── db/            # conexión, migraciones SQL y seeders
├── models/        # modelos de Sequelize y sus relaciones
├── routes/        # rutas de cada módulo
├── utils/         # validaciones y manejo de errores
├── server.js      # servidor Express
└── index.js       # punto de entrada
```

Cada módulo sigue el mismo flujo: **ruta → controlador → modelo**. Los **decoradores** controlan qué datos se devuelven al cliente y los **utils** centralizan las validaciones y los errores.

## Endpoints

Todas las rutas empiezan con `/api`.

| Módulo | Método | Ruta | Descripción |
|---|---|---|---|
| Empresas | `GET` | `/company` | Listar (`search`, `trashed=with\|only`, `sort_by`, `order`, `withoutPagination=1`); todos los roles |
| | `POST` | `/company` | Crear (solo `ADMIN`) |
| | `GET` | `/company/:id` | Ver una empresa; todos los roles |
| | `PUT` | `/company/:id` | Editar el nombre (solo `ADMIN`) |
| | `DELETE` | `/company/:id` | Desactivar (solo `ADMIN`; sus productos no cambian) |
| | `PUT` | `/company/:id/restore` | Reactivar (solo `ADMIN`) |
| Categorías | `GET` | `/category` | Listar (`search`, `trashed=with\|only`, `sort_by`, `order`, `withoutPagination=1`); todos los roles |
| | `POST` | `/category` | Crear (solo `ADMIN`) |
| | `GET` | `/category/:id` | Ver una categoría; todos los roles |
| | `PUT` | `/category/:id` | Editar el nombre (solo `ADMIN`) |
| | `DELETE` | `/category/:id` | Desactivar (solo `ADMIN`; sus productos no cambian) |
| | `PUT` | `/category/:id/restore` | Reactivar (solo `ADMIN`) |
| Categorías | `GET` `POST` | `/category` | Listar y crear |
| | `GET` `PUT` `DELETE` | `/category/:id` | Ver, editar y eliminar |
| Productos | `GET` | `/product` | Listar (`search`, `category_id`, `company_id`, `low_stock=1` (stock igual o menor al mínimo), `trashed=with\|only`, `sort_by`, `order`, `withoutPagination=1`); todos los roles |
| | `POST` | `/product` | Crear (solo `ADMIN`) |
| | `GET` | `/product/:id` | Ver un producto; todos los roles |
| | `PUT` | `/product/:id` | Editar nombre, precios, stock, stock mínimo, categoría y empresa (solo `ADMIN`) |
| | `DELETE` | `/product/:id` | Desactivar (solo `ADMIN`; no se borra: las ventas lo conservan) |
| | `PUT` | `/product/:id/restore` | Reactivar (solo `ADMIN`) |
| Usuarios (solo `ADMIN`) | `GET` `POST` | `/user` | Listar (`search`, `role`, `trashed=with\|only` para incluir los desactivados, `sort_by`, `order`) y crear |
| | `GET` `PUT` | `/user/:id` | Ver y editar (nombre, email, rol, contraseña) |
| | `DELETE` | `/user/:id` | Desactivar (no se borra: sus ventas y cajas se conservan) |
| | `PUT` | `/user/:id/restore` | Reactivar |
| Proveedores | `GET` | `/supplier` | Listar (`search` por nombre o teléfono, `trashed=with\|only`, `sort_by`, `order`, `withoutPagination=1`); todos los roles |
| | `POST` | `/supplier` | Crear con nombre y teléfono (solo `ADMIN`) |
| | `GET` | `/supplier/:id` | Ver un proveedor; todos los roles |
| | `PUT` | `/supplier/:id` | Editar nombre o teléfono (solo `ADMIN`) |
| | `DELETE` | `/supplier/:id` | Desactivar (solo `ADMIN`) |
| | `PUT` | `/supplier/:id/restore` | Reactivar (solo `ADMIN`) |
| Compras | `GET` | `/purchase` | Listar, de la más nueva a la más vieja (`supplier_id`, `from`, `to` en `YYYY-MM-DD`); solo `ADMIN` |
| | `POST` | `/purchase` | Registrar: proveedor, fecha (por defecto hoy), nota y productos con unidades, total pagado y vencimiento. Suma el stock y actualiza el costo. Con `paid_with` (`OUTSIDE` por defecto, `CASH` o `QR`) se paga con la caja abierta (solo `ADMIN`) |
| | `GET` | `/purchase/:id` | Ver una compra con sus productos (solo `ADMIN`) |
| | `PUT` | `/purchase/:id/void` | Anular con motivo; resta el stock si alcanza y, si su caja sigue abierta, borra su gasto (solo `ADMIN`) |
| Métodos de pago | `GET` | `/payment-method` | Métodos activos (`CASH`, `QR`) |
| Caja | `POST` | `/shift/open` | Abrir la caja de la tienda; sin `initial_balance` usa el efectivo contado en el último cierre (si ya hay una abierta, la devuelve) |
| | `GET` | `/shift/active` | Caja abierta de la tienda con sus totales y las ventas de hoy (`today.sales`, `today.my_sales`); sin caja, 404 con `last_close_balance` (efectivo) |
| | `GET` | `/shift` | Listar cajas (`status`, `user_id`, `from`, `to`, `has_discrepancy`); `SELLER` solo ve la abierta |
| | `GET` | `/shift/:id` | Detalle con totales y conciliación |
| | `POST` | `/shift/:id/close` | Cerrar (solo `ADMIN`): monto contado por cada método activo |
| | `GET` | `/shift/:id/sales` | Ventas de la caja (`status=VALID\|VOIDED\|ALL`, `user_id`) |
| | `GET` `POST` | `/shift/:id/expenses` | Gastos y devoluciones de la caja |
| | `DELETE` | `/shift/:id/expenses/:expenseId` | Eliminar un gasto (caja abierta; quien lo registró o `ADMIN`) |
| Ventas | `POST` | `/sale` | Vender en la caja abierta (varios productos, descuenta stock) |
| | `GET` | `/sale/:id` | Ver una venta |
| | `PUT` | `/sale/:id/void` | Anular (devuelve el stock) |
| | `GET` | `/sale/voided` | Anuladas (`refund_pending=true`: por devolver) |
| Reportes | `GET` | `/report/daily` | Ventas y ganancia por día (`from`, `to`, hasta 92 días; solo `ADMIN`) |

### Ventas por caja

Todas las rutas de caja y ventas piden sesión (`Authorization: Bearer <token>`).

- **Caja (`shifts`)**: es de la tienda: hay como mucho una abierta. Cualquier usuario la abre, vende y registra gastos en ella; cada venta y cada gasto guardan quién lo registró. Al abrir se propone el efectivo contado en el último cierre (`previous_balance`); el QR empieza en 0, porque ese dinero va a la cuenta con cada venta. Si se cambia, `opening_difference` muestra la diferencia. Solo `ADMIN` la cierra, y cerrar no es obligatorio: puede seguir abierta varios días. `ADMIN` ve todas las cajas; `SELLER`, solo la abierta.
- **Venta (`sales` + `sale_items`)**: una venta tiene varios productos, se cobra con un método de pago y va a la caja abierta de la tienda. Usa el precio del catálogo, lo guarda en cada ítem junto con el precio de compra del producto (`unit_cost`, para la ganancia) y descuenta el stock. Si un producto no existe, no tiene precio o no alcanza el stock, no se registra nada.
- **Cierre**: se informa el monto contado de cada método activo. Por método se calcula lo esperado (`inicial + ventas - gastos - devoluciones`) y se guarda la conciliación (`shift_reconciliations`) con la diferencia.
- **Anulación (`sale_voids`)**: repone el stock. Un `SELLER` solo anula sus propias ventas; `ADMIN`, cualquiera.
- **Devolución**: si la venta se anuló con su caja **ya cerrada**, el dinero salió con esa caja. Se devuelve como gasto de la caja abierta (`POST /shift/:id/expenses` con `sale_void_id`), una sola vez y sin superar el total.
- **Compra pagada con la caja**: con `paid_with: "CASH"` (efectivo del cajón) o `"QR"` (cuenta QR de la tienda) la compra crea en la caja abierta un gasto por el total en ese método ("Compra #N – Proveedor", `purchase_id`); compra y gasto se guardan juntos, y sin caja abierta no se puede (`REGISTER_CLOSED`). En los totales de la caja sale aparte (`purchases`) y no es un gasto vario para la ganancia. Ese gasto no se borra desde la caja (`PURCHASE_EXPENSE`): se anula la compra. Al anularla, el gasto se borra si su caja sigue abierta; si ya se cerró, queda.
- **Ventas y ganancia** (solo `ADMIN`): ventas = lo vendido en ventas válidas; ganancia = precio de venta − precio de compra guardado en cada producto vendido (`unit_cost`); ganancia final = ganancia − gastos. No restan las compras a proveedores ni las devoluciones. Los productos sin precio de compra suman en ventas pero no en ganancia (`without_cost`). `GET /shift/:id` y el cierre traen `profit` con el desglose por vendedor; `GET /shift/active` trae `today.profit`; `GET /report/daily` da lo mismo por cada día según la fecha de la venta.

## Cómo ejecutarlo

Requisitos: **Node.js 20 o superior** y **Docker** (la base de datos MariaDB corre en un contenedor).

```bash
git clone https://github.com/rkpacasi24/store.git
cd store
npm install

cp .env.example .env    # los valores por defecto ya sirven con Docker
npm run db:up           # levanta MariaDB en el puerto 3306
npm run migrate         # crea las tablas
npm run user:create -- --name "Admin" --email admin@tienda.com --password "clave-segura" --role ADMIN
npm run dev             # http://localhost:3000/api
```

### Base de datos con Docker

| Comando | Qué hace |
|---|---|
| `npm run db:up` | Levanta MariaDB en segundo plano |
| `npm run db:logs` | Muestra los logs de MariaDB |
| `npm run db:down` | Detiene MariaDB (los datos se conservan) |
| `docker compose down -v` | Detiene MariaDB y **borra todos los datos** |

El contenedor toma `DB_PORT`, `DB_PASSWORD` y `DB_NAME` del `.env`, así que la API y la base de datos siempre usan los mismos valores.

`STORE_TIMEZONE` (por defecto `America/La_Paz`) marca dónde empieza y termina el día de la tienda: las ventas de hoy, la fecha de una compra y los filtros por fecha. Así no depende de la hora del servidor.

### Formato

El código se formatea con Prettier (`.prettierrc.json`). En VS Code instala la extensión recomendada **Prettier** y se formatea al guardar.

| Comando | Qué hace |
|---|---|
| `npm run format` | Formatea todo el código |
| `npm run format:check` | Solo revisa el formato, sin cambiar nada |

## Próximos pasos

- [x] Inicio de sesión de usuarios con JWT (roles ADMIN y SELLER)
- [ ] Módulo de ventas
- [ ] Pruebas automatizadas
- [ ] Frontend en React

---

Hecho por **Romina Pacasi** · [github.com/rkpacasi24](https://github.com/rkpacasi24)
