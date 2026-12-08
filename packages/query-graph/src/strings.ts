export default {
  displayPredicate: (value: string) => value?.replace(/^biolink:/, '').replaceAll('_', ' ') || '',
}
