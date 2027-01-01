import type { Player } from "@/main";
import type { APIPlayer, CommonPluginFilters, FilterNames, FilterValue, Filters, JsonObject } from "@/types";
import type { VoiceState } from "@/voice";

/**
 * Utility class for managing filters
 */
export class FilterManager<PluginFilters extends JsonObject = CommonPluginFilters> {
  #cache: APIPlayer;
  #voice: VoiceState;

  constructor(player: Player, guildId: string) {
    if (player.queues.has(guildId)) throw new Error(`A Queue already exists with its own FilterManager`);

    const _player = player.queues.cache.get(guildId);
    if (!_player) throw new Error(`No player found for guild '${guildId}'`);

    const voice = player.voices.get(guildId);
    if (!voice) throw new Error(`No connection found for guild '${guildId}'`);

    this.#cache = _player;
    this.#voice = voice;
  }

  /**
   * Raw lavalink player filters object.
   * For reference or advanced usage only
   */
  get current() {
    return this.#cache.filters as Filters<PluginFilters>;
  }

  /**
   * Get the value of a filter
   * @param name Name of the filter
   */
  get<Name extends FilterNames<PluginFilters>>(name: Name) {
    return (this.#cache.filters[name as keyof Filters]
      ?? (this.#cache.filters as Filters<PluginFilters>).pluginFilters?.[name as keyof PluginFilters]
      ?? null) as FilterValue<Name, PluginFilters> | null;
  }

  /**
   * Set the value of a filter
   * @param name Name of the filter
   * @param value Value for the filter
   * @param isPlugin Whether the filter comes from a plugin
   */
  async set<Name extends FilterNames<PluginFilters>, Value extends FilterValue<Name, PluginFilters>>(
    name: Name,
    value: Value,
    isPlugin = false
  ) {
    if (isPlugin) {
      (this.#cache.filters as Filters<PluginFilters>).pluginFilters ??= {} as PluginFilters;
      (this.#cache.filters as Filters<PluginFilters>).pluginFilters![name] = value as PluginFilters[Name];
    } else {
      this.#cache.filters[name as keyof Filters] = value as any;
    }
    await this.override(this.#cache.filters as Filters<PluginFilters>);
    return this.get(name);
  }

  /**
   * Check if a filter is active
   * @param name Name of the filter
   */
  has<Name extends FilterNames<PluginFilters>>(name: Name) {
    if (Object.hasOwn(this.#cache.filters, name)) return true;
    if (this.#cache.filters.pluginFilters === undefined) return false;
    return Object.hasOwn(this.#cache.filters.pluginFilters, name);
  }

  /**
   * Remove filters by name
   * @param names Names of filters to remove
   */
  async remove<Name extends FilterNames<PluginFilters>>(...names: Name[]) {
    if (names.length === 0) return this.#cache.filters as Filters<PluginFilters>;
    for (const filter in this.#cache.filters) {
      if (names.includes(filter as Name)) delete this.#cache.filters[filter as keyof Filters];
    }
    for (const filter in this.#cache.filters.pluginFilters) {
      if (!names.includes(filter as Name)) continue;
      delete (this.#cache.filters as Filters<PluginFilters>).pluginFilters![filter as keyof PluginFilters];
    }
    return this.override(this.#cache.filters as Filters<PluginFilters>);
  }

  /**
   * Remove filters by type (all if none specified)
   * @param type `native` for built-in, `plugin` for plugins
   */
  async clear(type?: "native" | "plugin") {
    switch (type) {
      case "plugin":
        return this.remove("pluginFilters");
      case "native":
        return this.override({ pluginFilters: this.#cache.filters.pluginFilters as PluginFilters });
      default:
        return this.override({});
    }
  }

  /**
   * Shallow merge an object of filters
   * @param filters Object of filters
   */
  async merge(filters: Filters<PluginFilters>) {
    return this.override({ ...(this.#cache.filters as Filters<PluginFilters>), ...filters });
  }

  /**
   * Set an object of filters
   * @param filters Object of filters
   */
  async override(filters: Filters<PluginFilters>) {
    if (this.#voice.unusable) throw new Error("Connection is (or being) destroyed");
    const player = await this.#voice.node.rest.updatePlayer(this.#voice.guildId, { filters });
    Object.assign(this.#cache, player);
    return player.filters as Filters<PluginFilters>;
  }
}
