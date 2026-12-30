import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';

export type SelectOption = {
    id: number;
    label: string;
};

type Props = {
    label: string;
    value: string | null;
    placeholder: string;
    options: SelectOption[];
    onSelect: (option: SelectOption) => void;
    disabled?: boolean;
};

export function SelectField({
    label,
    value,
    placeholder,
    options,
    onSelect,
    disabled = false,
}: Props) {
    const [open, setOpen] = useState(false);

    const handleSelect = (option: SelectOption) => {
        onSelect(option);
        setOpen(false);
    };

    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <Pressable
                onPress={() => !disabled && setOpen(true)}
                disabled={disabled}
                style={({ pressed }) => [
                    styles.select,
                    disabled && styles.selectDisabled,
                    pressed && !disabled && styles.selectPressed,
                ]}
            >
                <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
                    {value ?? placeholder}
                </Text>
                <Ionicons name="chevron-down" size={18} color={colors.textLight} />
            </Pressable>

            <Modal
                visible={open}
                transparent
                animationType="fade"
                onRequestClose={() => setOpen(false)}
            >
                <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
                    <Pressable style={styles.sheet} onPress={() => {}}>
                        <Text style={styles.sheetTitle}>{label}</Text>
                        {options.length === 0 ? (
                            <Text style={styles.empty}>Aucune option disponible.</Text>
                        ) : (
                            <ScrollView style={styles.options} showsVerticalScrollIndicator={false}>
                                {options.map((option) => {
                                    const selected = option.label === value;
                                    return (
                                        <Pressable
                                            key={option.id}
                                            onPress={() => handleSelect(option)}
                                            style={({ pressed }) => [
                                                styles.option,
                                                pressed && styles.optionPressed,
                                            ]}
                                        >
                                            <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                                                {option.label}
                                            </Text>
                                            {selected && (
                                                <Ionicons name="checkmark" size={18} color={colors.navy} />
                                            )}
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        )}
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    field: { marginTop: 10 },
    label: { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 6 },
    select: {
        height: 46,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
    },
    selectDisabled: { opacity: 0.5 },
    selectPressed: { opacity: 0.75 },
    value: { flex: 1, fontSize: 14, color: colors.text, marginRight: 8 },
    placeholder: { color: colors.textLight },

    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    sheet: {
        width: '100%',
        maxHeight: '60%',
        backgroundColor: colors.card,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.navy, marginBottom: 8 },
    options: { flexGrow: 0 },
    empty: { fontSize: 13, color: colors.textMuted, paddingVertical: 14, textAlign: 'center' },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 10,
    },
    optionPressed: { backgroundColor: colors.background },
    optionText: { fontSize: 15, color: colors.text },
    optionTextSelected: { fontWeight: '700', color: colors.navy },
});