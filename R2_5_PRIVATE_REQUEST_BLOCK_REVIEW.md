# R2_5 — Private Request Block Review

`send_private_request` fue preservado por R2_4 y su cuerpo incluye comprobación bilateral de blocks. La contención DML de R2_4 permanece aplicada. El requisito R2_5 queda cubierto estructuralmente para nuevas solicitudes, pero requiere QA aislada con safe-read surfaces para certificar la composición completa.
