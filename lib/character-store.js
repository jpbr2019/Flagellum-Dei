async function updateVersionedCharacter(client, char, patch) {
  const version = Number(char.version);
  if (!Number.isSafeInteger(version) || version < 0) {
    return { data: null, error: { code: 'VERSION_MIGRATION_REQUIRED', message: 'Aplique a migração Supabase de versionamento de personagens.' } };
  }

  const { data, error } = await client.from('characters')
    .update(patch)
    .eq('id', char.id)
    .eq('version', version)
    .select('*')
    .maybeSingle();
  if (error?.code === '42703' && String(error.message).toLowerCase().includes('version')) {
    return { data: null, error: { code: 'VERSION_MIGRATION_REQUIRED', message: 'Aplique a migração Supabase de versionamento de personagens.' } };
  }
  if (error || data) return { data, error };
  return { data: null, error: { code: 'CHARACTER_CONFLICT', message: 'O personagem mudou em outra operação. Atualize e tente novamente.' } };
}

module.exports = { updateVersionedCharacter };
