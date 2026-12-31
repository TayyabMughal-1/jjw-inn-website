<?php

namespace Database\Seeders;

use App\Models\BlogPost;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BlogPostSeeder extends Seeder
{
    public function run(): void
    {
        $posts = [
            ['title' => 'A Slow Morning in Cannonborough-Elliotborough', 'slug' => 'slow-morning-cannonborough-elliotborough', 'category' => 'Neighborhood', 'status' => 'published', 'featured' => true, 'published_at' => '2026-12-18 09:00:00', 'excerpt' => 'A gentle start to the day, with neighborhood coffee, historic porches, and an easy walk from Line Street.', 'body' => '<p>Charleston mornings move at their own pace. Step out from the inn, find a favorite neighborhood coffee, and let the historic streets set the tone for your day.</p><h2>Start close to home</h2><p>Cannonborough-Elliotborough makes it easy to explore on foot. Come back to a quiet private stay when you are ready for a slower afternoon.</p>'],
            ['title' => 'Autumn Porch Evenings in Historic Charleston', 'slug' => 'autumn-porch-evenings-charleston', 'category' => 'Neighborhood', 'status' => 'draft', 'published_at' => null, 'excerpt' => 'Experience crisp October evenings, historic Cannonborough-Elliotborough walks, and boutique suites at The Jonathan Jasper Wright Inn.', 'body' => '<p>As October settles into downtown Charleston, summer humidity gives way to crisp evenings and golden late-afternoon light along Line Street. It is our favorite season to welcome guests onto the porch.</p><h2>Why autumn is Charleston’s quietest treasure</h2><p>Walking to King Street at five o’clock feels effortless in the cooler air, and neighborhood patios stay lively well past sunset without the midday heat.</p>'],
            ['title' => 'Five Minutes to King Street: Walking Route', 'slug' => 'five-minutes-to-king-street', 'category' => 'Neighborhood', 'status' => 'published', 'published_at' => '2026-12-12 09:00:00', 'excerpt' => 'A simple walk from Line Street to Charleston’s lively King Street corridor.', 'body' => '<p>One of the pleasures of staying at the inn is how quickly the neighborhood opens up around you. King Street is about five minutes away on foot.</p>'],
            ['title' => 'Best Morning Coffee & Pastries Near Line Street', 'slug' => 'best-coffee-pastries-line-street', 'category' => 'Dining & Cafes', 'status' => 'published', 'published_at' => '2026-12-05 09:00:00', 'excerpt' => 'A few nearby spots for coffee, something sweet, and an easy start in Charleston.', 'body' => '<p>Start your day with a neighborhood coffee and pastry before setting out to explore Charleston. These local favorites are an easy walk from Line Street.</p>'],
            ['title' => 'Restoring 149 Line Street: Pine Floors & Porches', 'slug' => 'restoring-149-line-street', 'category' => 'Inside the Inn', 'status' => 'published', 'published_at' => '2026-11-28 09:00:00', 'excerpt' => 'A look at the details that make this historic Charleston inn feel cared for and welcoming.', 'body' => '<p>Restoring 149 Line Street meant keeping the character of the home while making every stay comfortable. The original pine floors and inviting porches remain part of the story.</p>'],
            ['title' => 'Winter Shelling Guide for Sullivan’s Island', 'slug' => 'winter-shelling-sullivans-island', 'category' => 'Day Trips', 'status' => 'draft', 'published_at' => null, 'excerpt' => 'A quieter season for a coastal day trip from downtown Charleston.', 'body' => '<p>Winter brings a calmer pace to the coast. Pack a warm layer, leave time for a walk, and enjoy the shoreline at Sullivan’s Island.</p>'],
        ];

        foreach ($posts as $post) {
            BlogPost::updateOrCreate(['slug' => $post['slug']], $post + ['author' => 'JJW Inn', 'featured' => false, 'tags' => []]);
        }

        $additional = [
            ['A Weekend Guide to Cannonborough-Elliotborough', 'Neighborhood', 'published'],
            ['Where to Find Live Music Near King Street', 'Dining & Cafes', 'published'],
            ['A Charleston Weekend Without a Car', 'Charleston Guides', 'published'],
            ['The Small Details Guests Remember', 'Inside the Inn', 'published'],
            ['A Rainy Day in Downtown Charleston', 'Charleston Guides', 'published'],
            ['A Walk Through the Historic District', 'Neighborhood', 'published'],
            ['Our Favorite Places for a Slow Lunch', 'Dining & Cafes', 'published'],
            ['Easy Day Trips from the Inn', 'Day Trips', 'published'],
            ['What to Pack for a Charleston Spring', 'Charleston Guides', 'published'],
            ['Porch Time: A Charleston Tradition', 'Inside the Inn', 'published'],
            ['A First-Timer’s Guide to the Peninsula', 'Charleston Guides', 'published'],
            ['Local Markets Worth an Early Start', 'Neighborhood', 'published'],
            ['From Line Street to the Waterfront', 'Day Trips', 'published'],
            ['Three Neighborhood Stops for Sweet Tea', 'Dining & Cafes', 'published'],
            ['Planning a Quiet Winter Weekend', 'Charleston Guides', 'published'],
            ['A Guide to Charleston’s Holiday Lights', 'Neighborhood', 'draft'],
            ['The Best Time for a Beach Walk', 'Day Trips', 'draft'],
            ['New Details from the Inn’s Renovation', 'Inside the Inn', 'draft'],
        ];

        foreach ($additional as $index => [$title, $category, $status]) {
            $slug = Str::slug($title);
            BlogPost::updateOrCreate(['slug' => $slug], [
                'title' => $title,
                'excerpt' => 'A local note from The Jonathan Jasper Wright Inn about '.$title.'.',
                'body' => '<p>Charleston is best discovered one neighborhood at a time. '.$title.' is one of the small experiences we love sharing with guests who stay at the inn.</p><h2>Make a little time to explore</h2><p>Start from Line Street, follow your curiosity, and enjoy an easy return to your private Charleston stay.</p>',
                'category' => $category,
                'author' => 'JJW Inn',
                'status' => $status,
                'featured' => false,
                'tags' => ['Charleston', $category],
                'published_at' => $status === 'published' ? now()->subDays(4 + $index)->setTime(9, 0) : null,
            ]);
        }
    }
}
