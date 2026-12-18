# Data model

No persistent fields change. TableSnapshot.id and TableSnapshot.cells retain
their existing validation. Round.drawn remains the committed sequence.
View.markedCount is derived from membership in drawn, ranges from 0 to 16.
View.order sorts markedCount descending then table ID ascending.
Neither view field is saved.
