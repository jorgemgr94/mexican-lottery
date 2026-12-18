# Gameplay contract

Route /rounds/play consumes existing committed active round snapshots.
Draw controls invoke the existing commit pipeline, including retries.
Sorting and enlargement never write storage. Language changes never draw.
Enlargement and history dialogs close with Escape and restore opener focus.
The full draw history retains chronological order.
