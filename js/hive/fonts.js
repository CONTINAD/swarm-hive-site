// The typefaces, added this way so the first paint never waits for another server. Until they land, hive.css draws the words in Arial cut to the same widths.
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Funnel+Display:wght@500;600;700&family=Funnel+Sans:wght@400;500;600&display=swap'; document.head.append(l); }
