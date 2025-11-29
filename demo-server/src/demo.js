import fs from 'fs';
import fsPromises from 'fs/promises';
import { parseTicks, parseEvent } from '@laihoe/demoparser2';

const YOUR_STEAM_ID = '76561198994139482';
const YOUR_DEMO_PATH = '/mnt/c/Program Files (x86)/Steam/steamapps/common/Counter-Strike Global Offensive/game/csgo/1.dem';

export const genArr = (start, length) => {
  return Array.from({ length }, (_, i) => i+start);
}

export const findLatestTick2 = (buf) => {
  const ticks = parseTicks(buf ?? YOUR_DEMO_PATH, [], undefined, undefined, true);
  
  return ticks.tick.reduce((max, current) => Math.max(max, current), 0);
}

export const findLatestTick = (buf, closest) => {
  const wantedTicks = genArr(closest, 3680);
  const ticks = parseTicks(buf ?? YOUR_DEMO_PATH, [], wantedTicks, undefined, true);
  
  return ticks.tick.reduce((max, current) => Math.max(max, current), 0);
}

export const findClosestTick = (buf) => {
  const events = parseEvent(buf ?? YOUR_DEMO_PATH, "round_start");

  return events.reduce((max, e) => Math.max(max, e.tick), 0);
}

export const getLatestInfo = (buf, closest) => {
  let res = parseTicks(buf ?? YOUR_DEMO_PATH, [
    "X", // m_position[x]
    "Y", // m_position[y]
    "player_name", // m_name
    "player_color", // m_color
    "team_num", // m_team
    "health", // m_health, m_is_dead
    "agent_skin", // ?? m_model_name
    "player_steamid", // "m_steam_id",
    "balance", // m_money
    "armor_value", // m_armor
    "yaw", // m_eye_angle
    "has_helmet", // m_has_helmet
    "has_defuser", // m_has_defuser
  ], genArr(closest, 100));
	// @TODO: m_player_data["m_weapons"] = nlohmann::json{};

  const local = res.find(p => p.player_steamid === YOUR_STEAM_ID)?.team_num ?? 2;
  const latestTick = res.map(p => p.tick).reduce((prev, cur) => prev > cur ? prev : cur, 0);

  res = res.filter(p => p.tick === latestTick && p.team_num !== 0);

  const players = {};

  for (const p of res) {
    players[p.player_steamid] = {
      tick: p.tick,
      m_idx: p.steamid,
      m_name: p.player_name,
      m_color: p.player_color,
      m_team: p.team_num,
      m_health: p.health,
      // m_model_name: p.agent_skin,
      m_is_dead: p.health <= 0,
      m_steam_id: p.player_steamid,
      m_money: p.balance,
      m_armor: p.armor_value,
      m_eye_angle: p.yaw,
      m_has_helmet: p.has_helmet,
      m_has_defuser: p.has_defuser,
      m_position: {
        y: p.Y,
        x: p.X,
      },

      // zaglushki
      m_model_name: p.team_num === 3 ? 'ctm_sas' : 'tm_balkan_varianti',
    };
  }

  return {
    tick: latestTick,
    m_local_team: local,
    m_players: Object.values(players),
  }
}

export const watchDemo = (cb) => {
  fs.watchFile(YOUR_DEMO_PATH, (cur) => {
    cb(cur.size > 0);
  });
}

export const readDemo = async () => {
  return fsPromises.readFile(YOUR_DEMO_PATH);
}
