# 07 · Análisis: reglas

Cuánto gasta Carlos por mes, comparado con los meses anteriores, y cuánto suben los precios de lo
que él compra (su inflación personal). Todo número se abre hasta las compras y los ítems de donde
sale (constitución, V).

**Lo que no está acá, y por qué:**

- **No hay categorías, presupuesto, topes ni alertas:** Carlos no los necesita.
- **No se compara con la inflación oficial (INDEC):** habría que traer ese dato de afuera todos los
  meses; la inflación personal sale solo de las compras de Carlos.
- **No se compara por comercio ni por medio de pago:** no lo pidió; el medio de pago ni se guarda.
- **La inflación personal no une productos sin código de barras entre comercios** (06): la carne o
  la verdura compradas en otro comercio que el mes anterior no entran en la cuenta.

## 1. El gasto del mes

- **R1.1** **El gasto de un mes** es la suma de los totales impresos de las compras con fecha en ese
  mes calendario: lo que salió del bolsillo, con los descuentos ya restados y con IVA.
- **R1.2** **Se ven los últimos 12 meses,** el en curso incluido y marcado «en curso». Un mes sin
  compras vale $ 0,00. Los meses anteriores a la primera compra no se muestran.
- **R1.3** **«A esta altura del mes pasado»:** lo gastado el mes anterior desde el día 1 hasta el
  mismo día del mes que hoy (o hasta su último día, si el mes anterior es más corto), al lado de lo que
  va del mes en curso y la diferencia en porcentaje: «Llevás $ 412.300,00 · a esta altura del mes
  pasado llevabas $ 380.150,20 (+8,5 %)».
- **R1.4** **Cada mes se abre** en la lista de compras de ese mes (04 · R2.3).

## 2. La inflación personal

- **R2.1** **Qué entra:** se compara un mes con el anterior, con los productos comprados en los dos
  meses (06 · R1: el mismo código de barras en cualquier comercio; sin código de barras, en el mismo
  comercio). Los ítems en negativo no cuentan.
- **R2.2** **El precio de un producto en el mes** es la suma de sus importes antes de descuentos
  dividida la suma de sus cantidades (06 · R5.2).
- **R2.3** **La cuenta:** cuánto cambió el precio de cada producto, promediado según lo que se gastó
  en cada uno el mes anterior (sus importes). Si la leche fue $ 7.200 y el cacao $ 12.000 en
  noviembre, y en diciembre la leche subió 8,2 % y el cacao 9,7 %, la inflación personal de diciembre
  es +9,1 %.
- **R2.4** **La cobertura:** al lado se dice qué parte de lo comprado en el mes entró en la cuenta
  (los importes de los productos que se compararon sobre todos los importes del mes): «Calculada con
  productos que suman el 55 % de lo que compraste».
- **R2.5** **Sin productos para comparar,** en lugar del número: «No hay productos comprados en
  noviembre y en diciembre para comparar».
- **R2.6** **Los últimos 12 meses:** la inflación personal acumulada encadena los meses que tienen
  número y dice con cuántos se calculó: «+38,4 % en 12 meses (con 10 de 12 meses)».
- **R2.7** **El mes en curso** se calcula con lo que va del mes y está marcado «en curso».
- **R2.8** **Cada número se abre** en los productos que entraron en la cuenta, ordenados por cuánto
  aportaron (lo que pesan por cuánto cambiaron), cada uno con su precio en los dos meses y su
  variación; tocar uno abre su evolución (06 · pantalla 2). La acumulada (R2.6) se abre en los meses
  que la forman, cada uno con su inflación y su cobertura; tocar un mes abre sus productos.
- **R2.9** **Todo se calcula con las compras como están hoy:** corregir, borrar o reemplazar una
  compra (04 · R4.6, R5.2; 03 · R5.4) o unir dos productos (06 · R3.4) cambia el gasto y la inflación
  personal de los meses que toca, también los pasados.

## Escenarios

### El gasto del mes

- **E01** **Dado** tres compras en diciembre por $ 77.082,15, $ 50.000,00 y $ 20.000,00, **cuando** se
  mira diciembre, **entonces** el gasto es $ 147.082,15.
- **E02** **Dado** la compra de Diarco, con $ 89.097,01 de importes y $ 12.014,86 de descuentos,
  **cuando** se suma al mes, **entonces** suma $ 77.082,15, su total.
- **E03** **Dado** compras desde agosto y hoy en diciembre, **cuando** se mira Gastos, **entonces** se
  ven agosto a diciembre, diciembre marcado «en curso», y no los meses anteriores a agosto.
- **E04** **Dado** octubre sin compras entre septiembre y noviembre con compras, **cuando** se mira,
  **entonces** octubre vale $ 0,00.
- **E05** **Dado** hoy 31 de marzo, **cuando** se calcula «a esta altura del mes pasado», **entonces**
  se toma febrero entero.
- **E06** **Dado** hoy 8 de diciembre, con $ 120.000 gastados en diciembre y $ 100.000 del 1 al 8 de
  noviembre, **cuando** se mira, **entonces** dice «a esta altura del mes pasado llevabas
  $ 100.000,00 (+20,0 %)».
- **E07** **Dado** un mes, **cuando** Carlos lo toca, **entonces** se abre la lista de compras de ese
  mes.

### La inflación personal

- **E08** **Dado** la leche (noviembre $ 7.200 por 3 un.; diciembre $ 7.793,61 por 3 un.) y el cacao
  (noviembre $ 12.000; diciembre $ 13.158,75), **cuando** se calcula diciembre, **entonces** da
  +9,1 %.
- **E09** **Dado** una Coca Cola comprada en Diarco en noviembre y en Coto en diciembre, **cuando** se
  calcula diciembre, **entonces** entra en la cuenta (mismo código de barras).
- **E10** **Dado** el bife de Diarco en noviembre y el de Coto en diciembre, **cuando** se calcula
  diciembre, **entonces** no entra en la cuenta.
- **E11** **Dado** un mes en que solo se compraron productos que no se compraron el mes anterior,
  **cuando** se calcula, **entonces** dice «No hay productos comprados en noviembre y en diciembre
  para comparar».
- **E12** **Dado** que en diciembre se compraron $ 100.000 en importes y los productos comparables
  suman $ 55.000, **cuando** se mira, **entonces** dice «con productos que suman el 55 % de lo que
  compraste».
- **E13** **Dado** el cacao comprado con un 15 % de descuento en diciembre y sin descuento en
  noviembre, al mismo precio de lista, **cuando** se calcula, **entonces** su variación es 0,0 %.
- **E14** **Dado** dos meses con número, +3,0 % y +2,0 %, y el resto sin número, **cuando** se mira la
  acumulada, **entonces** dice «+5,1 % en 12 meses (con 2 de 12 meses)».
- **E15** **Dado** la inflación de diciembre, **cuando** Carlos la toca, **entonces** ve los productos
  que entraron, primero el que más aportó, con sus precios de noviembre y diciembre.

### Lo que cruza capítulos

- **E16** **Dado** una compra guardada con fecha 08/12 que era del 06/11, **cuando** Carlos corrige la
  fecha, **entonces** su total pasa del gasto de diciembre al de noviembre y la inflación personal de
  noviembre y de diciembre se vuelve a calcular.
- **E17** **Dado** la leche comprada una sola vez en noviembre y una en diciembre, y ningún otro
  producto en común, **cuando** Carlos borra la compra de noviembre, **entonces** diciembre pasa a
  decir «No hay productos comprados en noviembre y en diciembre para comparar».
- **E18** **Dado** una compra guardada sin cerrar, con total impreso $ 10.000,00 e ítems menos
  descuentos por $ 9.700,00, **cuando** se suma al mes, **entonces** suma $ 10.000,00, su total.
- **E19** **Dado** la acumulada «+5,1 % en 12 meses (con 2 de 12 meses)», **cuando** Carlos la toca,
  **entonces** ve los dos meses con su inflación y su cobertura, y tocar uno abre sus productos.
- **E20** **Dado** un producto por kilo comprado en noviembre y en diciembre con códigos internos
  distintos, que no entraba en la cuenta, **cuando** Carlos une los dos productos (06 · R3),
  **entonces** entra en la inflación personal de diciembre y sube la cobertura.
