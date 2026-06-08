-- =========================================================
-- Banco de dados: Projeto IoT - Arduino + DHT11 + Ethernet
-- Backend: PHP
-- Banco: MariaDB
-- Ambiente: Laragon
-- =========================================================

CREATE DATABASE IF NOT EXISTS iot_monitoramento
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE iot_monitoramento;

-- =========================================================
-- Tabela: usuarios
-- Login simples do sistema
-- =========================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    login VARCHAR(50) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- Tabela: sensores
-- Cadastro dos sensores/dispositivos Arduino
-- =========================================================

CREATE TABLE IF NOT EXISTS sensores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    nome VARCHAR(100) NOT NULL,
    chave_sensor VARCHAR(100) NOT NULL UNIQUE,
    ambiente VARCHAR(100) NOT NULL,
    descricao VARCHAR(255) NULL,
    tipo_sensor VARCHAR(50) NOT NULL DEFAULT 'DHT11',
    pino_dados TINYINT UNSIGNED NOT NULL DEFAULT 2
                COMMENT 'Pino digital do Arduino onde o sensor esta conectado (ex: 2 = D2)',
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_sensores_usuarios
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- =========================================================
-- Migracao: adiciona pino_dados se a tabela ja existia
-- Execute este bloco manualmente no phpMyAdmin se necessario
-- =========================================================
-- ALTER TABLE sensores
--     ADD COLUMN pino_dados TINYINT UNSIGNED NOT NULL DEFAULT 2
--     COMMENT 'Pino digital do Arduino onde o sensor esta conectado (ex: 2 = D2)'
--     AFTER tipo_sensor;

-- =========================================================
-- Tabela: configuracoes_sensores
-- Configurações individuais de cada sensor
-- =========================================================

CREATE TABLE IF NOT EXISTS configuracoes_sensores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sensor_id INT NOT NULL UNIQUE,

    intervalo_envio INT NOT NULL DEFAULT 60,

    temperatura_minima DECIMAL(5,2) DEFAULT 18.00,
    temperatura_maxima DECIMAL(5,2) DEFAULT 32.00,

    umidade_minima DECIMAL(5,2) DEFAULT 40.00,
    umidade_maxima DECIMAL(5,2) DEFAULT 80.00,

    alerta_temperatura TINYINT(1) NOT NULL DEFAULT 1,
    alerta_umidade TINYINT(1) NOT NULL DEFAULT 1,

    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_configuracoes_sensores
        FOREIGN KEY (sensor_id)
        REFERENCES sensores(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- =========================================================
-- Tabela: leituras
-- Histórico de temperatura e umidade enviado pelo Arduino
-- =========================================================

CREATE TABLE IF NOT EXISTS leituras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sensor_id INT NOT NULL,

    temperatura DECIMAL(5,2) NOT NULL,
    umidade DECIMAL(5,2) NOT NULL,

    ambiente VARCHAR(100) NOT NULL,
    ip_origem VARCHAR(45) NULL,

    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_leituras_sensores
        FOREIGN KEY (sensor_id)
        REFERENCES sensores(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- =========================================================
-- Índices para melhorar consultas
-- Usa procedure para compatibilidade com MySQL e MariaDB
-- (seguro executar mais de uma vez)
-- =========================================================

DROP PROCEDURE IF EXISTS iot_criar_indice;

DELIMITER //
CREATE PROCEDURE iot_criar_indice(
    IN p_tabela  VARCHAR(100),
    IN p_indice  VARCHAR(100),
    IN p_colunas VARCHAR(200)
)
BEGIN
    -- Só cria o índice se ele ainda não existir
    IF NOT EXISTS (
        SELECT 1
        FROM   information_schema.STATISTICS
        WHERE  TABLE_SCHEMA = DATABASE()
          AND  TABLE_NAME   = p_tabela
          AND  INDEX_NAME   = p_indice
    ) THEN
        SET @sql = CONCAT(
            'CREATE INDEX `', p_indice,
            '` ON `',         p_tabela,
            '` (',            p_colunas, ')'
        );
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

-- Cria os índices necessários
CALL iot_criar_indice('leituras', 'idx_leituras_sensor_id',   'sensor_id');
CALL iot_criar_indice('leituras', 'idx_leituras_criado_em',   'criado_em');
CALL iot_criar_indice('leituras', 'idx_leituras_sensor_data', 'sensor_id, criado_em');
CALL iot_criar_indice('sensores', 'idx_sensores_usuario_id',  'usuario_id');
CALL iot_criar_indice('sensores', 'idx_sensores_chave_sensor','chave_sensor');

-- Remove a procedure auxiliar após o uso
DROP PROCEDURE IF EXISTS iot_criar_indice;


-- =========================================================
-- Dados iniciais para teste
-- ATENÇÃO:
-- A senha abaixo é apenas exemplo.
-- No PHP real, a senha deve ser salva usando password_hash().
-- =========================================================

INSERT INTO usuarios (login, senha, ativo)
VALUES 
('admin', 'admin123', 1);

-- Sensor de exemplo
INSERT INTO sensores (
    usuario_id,
    nome,
    chave_sensor,
    ambiente,
    descricao,
    tipo_sensor,
    pino_dados,
    ativo
)
VALUES (
    1,
    'Sensor Sala',
    'SENSOR_SALA_001',
    'Sala',
    'Sensor DHT11 conectado ao Arduino com Shield Ethernet na porta D2',
    'DHT11',
    2,
    1
);

-- Configuração inicial do sensor
INSERT INTO configuracoes_sensores (
    sensor_id,
    intervalo_envio,
    temperatura_minima,
    temperatura_maxima,
    umidade_minima,
    umidade_maxima,
    alerta_temperatura,
    alerta_umidade
)
VALUES (
    1,
    60,
    18.00,
    32.00,
    40.00,
    80.00,
    1,
    1
);

-- Leituras de exemplo
INSERT INTO leituras (
    sensor_id,
    temperatura,
    umidade,
    ambiente,
    ip_origem
)
VALUES
(1, 25.50, 68.00, 'Sala', '192.168.0.50'),
(1, 25.80, 67.50, 'Sala', '192.168.0.50'),
(1, 26.10, 66.90, 'Sala', '192.168.0.50');