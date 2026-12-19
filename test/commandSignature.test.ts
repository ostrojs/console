import { afterEach, describe, expect, test } from '@jest/globals';
import { program } from 'commander';
import Application from '../src/application';
import Command from '../src/command';
import InputHandler from '../src/inputHandler';

const initialExitCode = process.exitCode;

afterEach(() => {
    program.commands.length = 0;
    process.exitCode = initialExitCode;
});

function register(signature: string, configure?: (command: Command) => void) {
    const app = new Application();
    // Let Jest observe argument errors without exiting the test process.
    program.exitOverride().configureOutput({ writeErr: () => {} });
    const inputs: InputHandler[] = [];

    class Report extends Command {
        get $signature() { return signature; }
        get $description() { return 'Generate a report'; }
        handle() { inputs.push(this.input); }
    }

    const command = new Report();
    configure?.(command);
    app.add(command);
    return { app, inputs, registered: program.commands[0] };
}

describe('Command signatures', () => {
    test('resolves required and optional positions by name', async () => {
        const { app, inputs, registered } = register('report <source> [destination]');
        expect(registered.name()).toBe('report');
        expect(registered.usage()).toContain('<source> [destination]');

        await app.run(['report', 'data.csv']);
        expect(inputs[0].argument('source')).toBe('data.csv');
        expect(inputs[0].argument('destination')).toBeUndefined();

        await app.run(app.parseCommand('report "new data.csv" "final report.txt"'));
        expect(inputs[1].argument('source')).toBe('new data.csv');
        expect(inputs[1].argument('destination')).toBe('final report.txt');
    });

    test('keeps spaces and punctuation in defaults and accepts explicit overrides', async () => {
        const { app, inputs, registered } = register('report <source>', command => {
            command.$arguments = [command.createArgument('title', 'Report title').default('Sales & costs: Q1')];
            command.$options = [command.createOption('-f, --format <kind>').default('text/plain')];
        });
        expect(registered.usage()).toContain('<source> [title]');
        const help = registered.helpInformation();
        expect(help).toContain('-f, --format <kind>');
        expect(help).toContain('Sales & costs: Q1');
        expect(help).toContain('text/plain');

        await app.run(['report', 'data.csv']);
        expect(inputs[0].argument('title')).toBe('Sales & costs: Q1');
        expect(inputs[0].option('format')).toBe('text/plain');

        await app.run(['report', 'data.csv', 'Q2', '-f', 'text/csv']);
        expect(inputs[1].argument('title')).toBe('Q2');
        expect(inputs[1].option('format')).toBe('text/csv');
    });

    test('resolves combined short flags and a long option with an attached value', async () => {
        const { app, inputs } = register('report', command => {
            command.$options = [
                command.createOption('-q, --quiet'),
                command.createOption('-v, --verbose'),
                command.createOption('-f, --format <kind>'),
            ];
        });
        await app.run(['report', '-qv', '--format=text/html']);
        expect(inputs[0].option('quiet')).toBe(true);
        expect(inputs[0].option('verbose')).toBe(true);
        expect(inputs[0].option('format')).toBe('text/html');
    });

    test('rejects a variadic argument before another position', () => {
        expect(() => register('report <sources...> [destination]')).toThrow(/variadic/);
    });

    test('rejects a required argument with an unusable default', () => {
        expect(() => register('report', command => {
            command.$arguments = [command.createArgument('source').required().default('data.csv')];
        })).toThrow(/default value for a required argument/);
    });

    test('rejects a shorthand option missing its value', async () => {
        const { app, inputs } = register('report', command => {
            command.$options = [command.createOption('-f, --format <kind>')];
        });
        await expect(app.run(['report', '-f'])).rejects.toMatchObject({ code: 'commander.optionMissingArgument' });
        expect(inputs).toHaveLength(0);
    });

    test('rejects a missing required position before the handler runs', async () => {
        const { app, inputs } = register('report <source>');
        await expect(app.run(['report'])).rejects.toMatchObject({ code: 'commander.missingArgument' });
        expect(inputs).toHaveLength(0);
    });
});
