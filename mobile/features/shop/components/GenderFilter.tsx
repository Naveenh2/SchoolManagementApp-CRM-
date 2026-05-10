import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { fontFamily } from '@core/theme/fonts';

interface GenderFilterProps {
  currentFilter: 'all' | 'boy' | 'girl';
  onFilterChange: (filter: 'all' | 'boy' | 'girl') => void;
}

export const GenderFilter: React.FC<GenderFilterProps> = ({ 
  currentFilter, 
  onFilterChange 
}) => {
  const filters: ('all' | 'boy' | 'girl')[] = ['all', 'boy', 'girl'];

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        {filters.map((filter) => {
          const isActive = currentFilter === filter;
          return (
            <TouchableOpacity
              key={filter}
              onPress={() => onFilterChange(filter)}
              style={[
                styles.filterButton,
                isActive && styles.activeButton
              ]}
              activeOpacity={0.8}
            >
              <Text style={[
                styles.filterText,
                isActive ? styles.activeText : styles.inactiveText
              ]}>
                {filter.toUpperCase()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    alignItems: 'flex-start',
  },
  innerContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeButton: {
    backgroundColor: 'white',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  filterText: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoExtraBold,
    letterSpacing: 1,
  },
  activeText: {
    color: '#2563EB',
  },
  inactiveText: {
    color: '#94A3B8',
  },
});