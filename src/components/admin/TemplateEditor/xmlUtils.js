export const configToXml = (config) => {
  const cats = (config.categories || []).map((c) =>
    `    <category value="${c.value}" visible="${c.visible}" color="${c.color}"/>`
  ).join('\n');

  const defFields = Object.entries(config.defaultFields || {}).map(([name, f]) =>
    `    <field name="${name}" visible="${f.visible}" required="${f.required || false}" showFor="${f.showFor || 'all'}"/>`
  ).join('\n');

  const fillers = (config.fillerWords || []).map((w) =>
    `    <word value="${w.value}" insertAs="${w.insertAs}"/>`
  ).join('\n');

  const customFields = (config.customFields || []).map((f) => {
    const attrs = [`    type="${f.type}"`, `    name="${f.name}"`, `    label="${f.label}"`,
      `    required="${f.required || false}"`, `    showFor="${f.showFor || 'all'}"`];
    if (f.placeholder) attrs.push(`    placeholder="${f.placeholder}"`);
    if (f.maxStars) attrs.push(`    maxStars="${f.maxStars}"`);
    if (f.min !== undefined) attrs.push(`    min="${f.min}"`);
    if (f.max !== undefined) attrs.push(`    max="${f.max}"`);
    if (f.step !== undefined) attrs.push(`    step="${f.step}"`);
    if (f.defaultValue !== undefined) attrs.push(`    defaultValue="${f.defaultValue}"`);

    if (f.options && f.options.length > 0) {
      const opts = f.options.map((o) => `      <option value="${o.value}">${o.label}</option>`).join('\n');
      return `    <field\n${attrs.join('\n')}>\n${opts}\n    </field>`;
    }
    return `    <field\n${attrs.join('\n')}/>`;
  }).join('\n\n');

  const speeds = (config.waveform?.playbackSpeeds || [0.5, 1, 1.5, 2]).join(',');

  return `<?xml version="1.0" encoding="UTF-8"?>
<template name="${config.name || 'Custom Template'}" version="1.0">

  <categories>
${cats}
  </categories>

  <defaultFields>
${defFields}
  </defaultFields>

  <fillerWords>
${fillers}
    <allowCustom>${config.allowCustomFiller !== false}</allowCustom>
  </fillerWords>

  <customFields>
${customFields}
  </customFields>

  <waveform>
    <minSegmentDuration>${config.waveform?.minSegmentDuration || 0.15}</minSegmentDuration>
    <defaultZoom>${config.waveform?.defaultZoom || 50}</defaultZoom>
    <playbackSpeeds>${speeds}</playbackSpeeds>
  </waveform>

</template>`;
};
