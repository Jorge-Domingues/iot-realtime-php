-- =========================================================
-- Script: seed_graficos.sql
-- Insere leituras fictícias simulando um ciclo diário completo
-- (24 horas) para o sensor de ID 1 no dia de HOJE.
-- Isso permite testar os gráficos com dados realistas imediatamente.
-- =========================================================

-- Limpa leituras anteriores do dia de hoje para o sensor 1 (evita duplicar ao reexecutar)
DELETE FROM leituras 
WHERE sensor_id = 1 
  AND DATE(criado_em) = CURRENT_DATE();

-- Insere leituras simulando variação de temperatura e umidade ao longo das 24 horas
-- Temperatura: começa fria de madrugada, esquenta à tarde, esfria à noite.
-- Umidade: inversamente proporcional (mais úmido à noite/madrugada, seco à tarde).
INSERT INTO leituras (sensor_id, temperatura, umidade, ambiente, ip_origem, criado_em)
VALUES
-- Madrugada (Frio e Úmido)
(1, 19.2, 82.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '00:00:00' HOUR_SECOND)),
(1, 18.8, 83.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '01:00:00' HOUR_SECOND)),
(1, 18.5, 85.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '02:00:00' HOUR_SECOND)),
(1, 18.1, 86.2, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '03:00:00' HOUR_SECOND)),
(1, 17.9, 87.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '04:00:00' HOUR_SECOND)),
(1, 18.2, 85.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '05:00:00' HOUR_SECOND)),

-- Manhã (Temperatura subindo, umidade caindo)
(1, 19.5, 80.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '06:00:00' HOUR_SECOND)),
(1, 21.0, 75.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '07:00:00' HOUR_SECOND)),
(1, 23.2, 68.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '08:00:00' HOUR_SECOND)),
(1, 25.0, 62.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '09:00:00' HOUR_SECOND)),
(1, 26.8, 58.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '10:00:00' HOUR_SECOND)),
(1, 28.1, 53.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '11:00:00' HOUR_SECOND)),

-- Tarde (Pico de calor e mais seco)
(1, 29.5, 48.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '12:00:00' HOUR_SECOND)),
(1, 30.8, 45.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '13:00:00' HOUR_SECOND)),
(1, 31.5, 42.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '14:00:00' HOUR_SECOND)),
(1, 31.0, 44.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '15:00:00' HOUR_SECOND)),
(1, 29.8, 48.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '16:00:00' HOUR_SECOND)),
(1, 28.3, 52.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '17:00:00' HOUR_SECOND)),

-- Noite (Esfriando e umidade subindo)
(1, 26.5, 58.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '18:00:00' HOUR_SECOND)),
(1, 24.8, 64.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '19:00:00' HOUR_SECOND)),
(1, 23.0, 70.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '20:00:00' HOUR_SECOND)),
(1, 21.8, 73.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '21:00:00' HOUR_SECOND)),
(1, 20.5, 77.0, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '22:00:00' HOUR_SECOND)),
(1, 19.8, 80.5, 'Sala', '192.168.1.177', DATE_ADD(CONVERT(CURRENT_DATE(), DATETIME), INTERVAL '23:00:00' HOUR_SECOND));
