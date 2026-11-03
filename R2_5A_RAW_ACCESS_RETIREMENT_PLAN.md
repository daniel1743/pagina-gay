# R2_5A — Plan de retiro de acceso raw

1. Recapturar producción y desplegar superficies seguras sin retirar raw reads.
2. Migrar y validar adapters/callers en preview.
3. Ejecutar matriz de perfiles, presencia, discovery, bloqueos e histórico.
4. Confirmar regresiones R2_1–R2_4, B01 y F1.
5. Sólo después preparar una revocación mínima de raw SELECT con rollback separado.

Cualquier caller desconocido detiene el retiro. No se autoriza SQL productivo en este packet.
