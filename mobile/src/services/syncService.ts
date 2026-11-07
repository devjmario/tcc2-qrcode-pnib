import { db } from "../database/database";
import { API_URL } from "./apiConfig";
import { getSession } from "./authService";

type Registro = Record<string, unknown>;

async function enviar(
  endpoint: string,
  dados: Registro,
  token: string
): Promise<void> {
  const resposta = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text();

    throw new Error(
      `Erro ${resposta.status} em ${endpoint}: ${detalhe}`
    );
  }
}

export async function sincronizarDados() {
  const sessao = await getSession();

  if (!sessao) {
    throw new Error("Faça login para sincronizar.");
  }

  const token = sessao.token;

  const usuarioId = sessao.usuario.id;

  if (!usuarioId) {
    throw new Error("Sessão sem ID de usuário.");
  }

  let propriedadesEnviadas = 0;
  let animaisEnviados = 0;
  let eventosEnviados = 0;
  let alteracoesEnviadas = 0;

  const propriedades = db.getAllSync<Registro>(
    `SELECT p.*
     FROM propriedades p
     WHERE p.usuario_id = ?
     ORDER BY p.criado_em`,
    [usuarioId]
  );

  for (const propriedade of propriedades) {
    if (propriedade.localizacao_id) {
      const localizacao = db.getFirstSync<Registro>(
        "SELECT * FROM localizacoes WHERE id = ?",
        [String(propriedade.localizacao_id)]
      );

      if (!localizacao) {
        throw new Error(
          `Localização ausente para propriedade ${propriedade.id}`
        );
      }

      await enviar("/localizacoes", localizacao, token);
    }

    await enviar("/propriedades", propriedade, token);

    propriedadesEnviadas++;
  }

  const animais = db.getAllSync<Registro>(
    `SELECT *
     FROM animais
     WHERE sincronizado = 0
     ORDER BY criado_em`
  );

  for (const animal of animais) {
    await enviar("/animais", animal, token);

    db.runSync(
      "UPDATE animais SET sincronizado = 1 WHERE id = ?",
      [String(animal.id)]
    );

    animaisEnviados++;
  }

  const eventos = db.getAllSync<Registro>(
    `SELECT *
     FROM eventos
     WHERE sincronizado = 0
     ORDER BY criado_em`
  );

  for (const evento of eventos) {
    await enviar("/eventos", evento, token);

    db.runSync(
      "UPDATE eventos SET sincronizado = 1 WHERE id = ?",
      [String(evento.id)]
    );

    eventosEnviados++;
  }

  const alteracoes = db.getAllSync<Registro>(
    `SELECT *
     FROM historico_alteracoes_animais
     WHERE sincronizado = 0
     ORDER BY alterado_em`
  );

  for (const alteracao of alteracoes) {
    await enviar("/historico-alteracoes", alteracao, token);

    db.runSync(
      `UPDATE historico_alteracoes_animais
       SET sincronizado = 1
       WHERE id = ?`,
      [String(alteracao.id)]
    );

    alteracoesEnviadas++;
  }

  const recebidos = await recuperarDados();

  return {
    ...recebidos,
    animaisEnviados,
    eventosEnviados,
    propriedadesEnviadas,
    alteracoesEnviadas,
  };
}

/** Recupera registros da conta autenticada sem descartar alterações locais pendentes. */
export async function recuperarDados() {
  const sessao = await getSession();
  if (!sessao) throw new Error("Faça login para recuperar os dados.");

  const resposta = await fetch(`${API_URL}/sync/dados`, {
    headers: { Authorization: `Bearer ${sessao.token}` },
  });
  if (!resposta.ok) {
    throw new Error(`Erro ${resposta.status} ao recuperar dados: ${await resposta.text()}`);
  }

  type Remoto = Record<string, any>;
  type Pacote = {
    localizacoes: Remoto[];
    propriedades: Remoto[];
    animais: Remoto[];
    eventos: Remoto[];
    alteracoes: Remoto[];
  };
  const dados = (await resposta.json()) as Pacote;
  for (const chave of ["localizacoes", "propriedades", "animais", "eventos", "alteracoes"] as const) {
    if (!Array.isArray(dados[chave])) throw new Error(`Resposta inválida: ${chave}`);
  }
  const usuarioId = sessao.usuario.id;

  // A transação evita um banco parcialmente importado em caso de falha.
  db.withTransactionSync(() => {
    for (const l of dados.localizacoes) {
      db.runSync(`INSERT OR IGNORE INTO localizacoes
        (id, endereco, municipio, uf, latitude, longitude)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [l.id, l.endereco ?? null, l.municipio, l.uf, l.latitude ?? null, l.longitude ?? null]);
    }
    for (const p of dados.propriedades) {
      if (p.usuario_id !== usuarioId) throw new Error("Propriedade de outra conta na resposta.");
      // Não sobrescreve possíveis alterações locais de propriedades (sem flag de pendência).
      db.runSync(`INSERT OR IGNORE INTO propriedades
        (id, usuario_id, localizacao_id, nome, codigo_estabelecimento, criado_em)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [p.id, usuarioId, p.localizacao_id ?? null, p.nome,
         p.codigo_estabelecimento ?? null, p.criado_em]);
    }
    for (const a of dados.animais) {
      if (a.usuario_id !== usuarioId) throw new Error("Animal de outra conta na resposta.");
      // O UPSERT não modifica animais que ainda têm edições locais pendentes.
      db.runSync(`INSERT INTO animais
        (id, identificacao, nome, raca, sexo, data_nascimento,
         propriedade_id, criado_em, sincronizado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
        ON CONFLICT(id) DO UPDATE SET
          identificacao = excluded.identificacao,
          nome = excluded.nome, raca = excluded.raca,
          sexo = excluded.sexo, data_nascimento = excluded.data_nascimento,
          propriedade_id = excluded.propriedade_id
        WHERE animais.sincronizado = 1`,
        [a.id, a.identificacao, a.nome ?? null, a.raca ?? null, a.sexo,
         a.data_nascimento ?? null, a.propriedade_id ?? null, a.criado_em]);
    }
    for (const e of dados.eventos) {
      db.runSync(`INSERT OR IGNORE INTO eventos
        (id, animal_id, tipo, data_evento, descricao, peso_kg,
         vacina, criado_em, sincronizado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [e.id, e.animal_id, e.tipo, e.data_evento, e.descricao ?? null,
         e.peso_kg ?? null, e.vacina ?? null, e.criado_em]);
    }
    for (const h of dados.alteracoes) {
      db.runSync(`INSERT OR IGNORE INTO historico_alteracoes_animais
        (id, animal_id, usuario_id, campo, valor_anterior,
         valor_novo, alterado_em, sincronizado)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [h.id, h.animal_id, usuarioId, h.campo, h.valor_anterior ?? null,
         h.valor_novo ?? null, h.alterado_em]);
    }
  });

  return {
    propriedadesRecebidas: dados.propriedades.length,
    animaisRecebidos: dados.animais.length,
    eventosRecebidos: dados.eventos.length,
    alteracoesRecebidas: dados.alteracoes.length,
  };
}
