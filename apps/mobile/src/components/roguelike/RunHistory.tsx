import type { RunHand, ScoreStep } from '@naipes/engine';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CardFace } from '@/components/shared/CardFace';
import { cardA11yLabel } from '@/components/shared/PlayingCard';
import { formatMult, formatNumber } from '@/game/format';
import {
  EDITION_TEXTS,
  ENHANCEMENT_TEXTS,
  es,
  HAND_NAMES,
  JOKER_TEXTS,
  SEAL_TEXTS,
} from '@/i18n/es';
import type { HandRecord, RunHistoryEntry } from '@/progress/progress';
import { spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';

const t = es.progress;

function stepLabel({ source }: ScoreStep, record: HandRecord): string {
  switch (source.kind) {
    case 'base':
      return HAND_NAMES[source.handType];
    case 'card': {
      const card = record.cards.find((played) => played.id === source.cardId);
      return card ? cardA11yLabel(card) : source.cardId;
    }
    case 'enhancement':
      return ENHANCEMENT_TEXTS[source.enhancement]?.name ?? source.enhancement;
    case 'seal':
      return SEAL_TEXTS[source.seal]?.name ?? source.seal;
    case 'joker': {
      const joker = record.jokers.find((held) => held.instanceId === source.instanceId);
      const name = JOKER_TEXTS[source.jokerId]?.name ?? source.jokerId;
      const edition = joker?.edition && EDITION_TEXTS[joker.edition]?.name;
      return source.hook === 'edition' && edition ? `${name} · ${edition}` : name;
    }
  }
}

function jokerNames(record: HandRecord): string[] {
  return record.jokers.map((joker) => {
    const name = JOKER_TEXTS[joker.jokerId]?.name ?? joker.jokerId;
    const edition = joker.edition && EDITION_TEXTS[joker.edition]?.name;
    return edition ? `${name} · ${edition}` : name;
  });
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      label={copied ? es.runOver.copied : label}
      onPress={() =>
        void Clipboard.setStringAsync(value)
          .then(setCopied)
          .catch(() => {})
      }
    />
  );
}

export function RecordDetails({
  record,
  score,
  type,
}: {
  record: HandRecord;
  score: number;
  type: RunHand;
}) {
  const names = jokerNames(record);
  const [stepsShown, setStepsShown] = useState(0);
  const total = `${formatNumber(record.chips)} × ${formatNumber(record.mult, 6)} → ${formatNumber(score)}`;
  const sheet = [
    `EzyAb2 · ${t.recordTitle}`,
    `${HAND_NAMES[type]} · ${t.recordLevel(record.level, record.ante)}`,
    total,
    `${t.recordCards}: ${record.cards.map(cardA11yLabel).join(', ')}`,
    `${t.recordJokers}: ${names.join(' → ') || t.noJokers}`,
    `${es.runOver.seed}: ${record.seed}`,
  ].join('\n');
  return (
    <Panel tone="paper" contentStyle={styles.panel} testID="hand-record">
      <Text variant="title">{HAND_NAMES[type]}</Text>
      <Text>{t.recordLevel(record.level, record.ante)}</Text>
      <Text variant="subtitle">{total}</Text>
      <Text variant="caption">{t.recordCards}</Text>
      <View style={styles.cards}>
        {record.cards.map((card) => (
          <View
            key={card.id}
            accessible
            accessibilityLabel={cardA11yLabel(card)}
            style={styles.card}
          >
            <CardFace card={card} />
            {card.seal ? <Text variant="caption">{SEAL_TEXTS[card.seal]?.name}</Text> : null}
            {!record.scoringIds.includes(card.id) ? (
              <Text variant="caption">{t.noScore}</Text>
            ) : null}
          </View>
        ))}
      </View>
      <Text variant="caption">{t.recordJokers}</Text>
      <Text>{names.join(' → ') || t.noJokers}</Text>
      <Button
        variant="ghost"
        label={stepsShown ? t.hideSteps : t.recordSteps}
        onPress={() => setStepsShown(stepsShown ? 0 : 24)}
      />
      {record.steps.slice(0, stepsShown).map((step, index) => (
        <Text variant="caption" key={index}>
          {stepLabel(step, record)} · {formatNumber(step.chips)} × {formatMult(step.mult)}
        </Text>
      ))}
      {stepsShown > 0 && stepsShown < record.steps.length ? (
        <Button
          variant="ghost"
          label={t.moreSteps}
          onPress={() => setStepsShown(stepsShown + 24)}
        />
      ) : null}
      <Text selectable>{`${es.runOver.seed} · ${record.seed}`}</Text>
      <CopyButton value={record.seed} label={es.runOver.copySeed} />
      <CopyButton value={sheet} label={t.recordCopy} />
    </Panel>
  );
}

export function RunHistory({ entries }: { entries: readonly RunHistoryEntry[] }) {
  if (entries.length === 0) return <Text center>{t.emptyHistory}</Text>;
  return entries.map((entry) => (
    <Panel key={entry.id} tone="paper" contentStyle={styles.panel}>
      <Text variant="subtitle">
        {t.historyStatus[entry.status]}
        {entry.endless ? ` · ${t.endless}` : ''}
      </Text>
      <Text>{t.historyEntry(entry.ante, formatNumber(entry.score))}</Text>
      <Text variant="caption" selectable>
        {entry.seed}
      </Text>
      <CopyButton value={entry.seed} label={es.runOver.copySeed} />
    </Panel>
  ));
}

const styles = StyleSheet.create({
  panel: { gap: spacing.sm, padding: spacing.md },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { alignItems: 'center', gap: spacing.xxs },
});
